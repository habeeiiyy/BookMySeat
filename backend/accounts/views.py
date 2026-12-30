from uuid import uuid4

import requests
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.base import ContentFile
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from config.pagination import StandardPagination
from .permissions import IsAdminRole
from .services.otp import create_otp, verify_otp
from .serializers import (
    EMAIL_CHANGE_SALT,
    MAX_PROFILE_IMAGE_BYTES,
    AdminUserSerializer,
    ChangePasswordSerializer,
    EmailChangeVerifyOTPSerializer,
    ForgotPasswordSerializer,
    GoogleAuthSerializer,
    LoginSerializer,
    PasswordResetOTPConfirmSerializer,
    RegisterSerializer,
    RequestEmailChangeSerializer,
    ResetPasswordSerializer,
    SignupVerifyOTPSerializer,
    UserProfileSerializer,
    VerifyEmailChangeSerializer,
    build_jwt_login_response,
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


_IMAGE_CONTENT_TYPE_EXT = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
}


def _is_valid_image_bytes(data, ext):
    if ext == '.jpg':
        return data.startswith(b'\xff\xd8\xff')
    if ext == '.png':
        return data.startswith(b'\x89PNG\r\n\x1a\n')
    if ext == '.webp':
        return len(data) >= 12 and data[:4] == b'RIFF' and data[8:12] == b'WEBP'
    return False


def _attach_google_profile_image(user, picture_url):
    if not picture_url or not picture_url.startswith(('https://', 'http://')):
        return
    try:
        response = requests.get(picture_url, timeout=5, stream=True)
        if response.status_code != 200:
            return
        content_type = (response.headers.get('content-type') or '').split(';')[0].strip().lower()
        ext = _IMAGE_CONTENT_TYPE_EXT.get(content_type)
        if not ext:
            return

        chunks = []
        total_bytes = 0
        for chunk in response.iter_content(chunk_size=8192):
            if not chunk:
                continue
            total_bytes += len(chunk)
            if total_bytes > MAX_PROFILE_IMAGE_BYTES:
                return
            chunks.append(chunk)

        image_bytes = b''.join(chunks)
        if not image_bytes or not _is_valid_image_bytes(image_bytes, ext):
            return

        filename = f'google_{user.id}_{uuid4().hex[:8]}{ext}'
        user.profile_image.save(filename, ContentFile(image_bytes), save=True)
    except Exception:
        # Never block Google Sign-In if downloading the optional avatar fails.
        return


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {'detail': 'Google Sign-In is not configured on the server.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        credential = serializer.validated_data['credential']

        try:
            idinfo = id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID,
            )
        except ValueError:
            return Response(
                {'detail': 'Invalid or expired Google token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if idinfo.get('iss') not in ('accounts.google.com', 'https://accounts.google.com'):
            return Response(
                {'detail': 'Invalid Google token issuer.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if idinfo.get('email_verified') is not True:
            return Response(
                {'detail': 'Google email address is not verified.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        google_sub = (idinfo.get('sub') or '').strip()
        email = (idinfo.get('email') or '').strip().lower()
        full_name = (idinfo.get('name') or '').strip()
        picture_url = (idinfo.get('picture') or '').strip()

        if not google_sub or not email:
            return Response(
                {'detail': 'Google account information is incomplete.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        is_new_or_needs_avatar = False

        with transaction.atomic():
            user = User.objects.select_for_update().filter(google_id=google_sub).first()
            if user is not None:
                if not user.is_active:
                    return Response(
                        {'detail': 'User account is disabled.'},
                        status=status.HTTP_401_UNAUTHORIZED,
                    )
                return Response(build_jwt_login_response(user), status=status.HTTP_200_OK)

            user = User.objects.select_for_update().filter(email__iexact=email).first()
            if user is not None:
                if not user.is_active:
                    return Response(
                        {'detail': 'User account is disabled.'},
                        status=status.HTTP_401_UNAUTHORIZED,
                    )
                if user.google_id and user.google_id != google_sub:
                    return Response(
                        {'detail': 'This email is already linked to a different Google account.'},
                        status=status.HTTP_409_CONFLICT,
                    )
                user.google_id = google_sub
                user.save(update_fields=['google_id'])
                is_new_or_needs_avatar = not bool(user.profile_image)
            else:
                try:
                    user = User.objects.create_user(
                        email=email,
                        full_name=(full_name or email.split('@')[0])[:150],
                        password=None,
                        google_id=google_sub,
                        role=User.Role.CUSTOMER,
                    )
                except IntegrityError:
                    return Response(
                        {'detail': 'An account conflict occurred. Please try signing in again.'},
                        status=status.HTTP_409_CONFLICT,
                    )
                is_new_or_needs_avatar = True

        if is_new_or_needs_avatar and picture_url:
            _attach_google_profile_image(user, picture_url)

        return Response(build_jwt_login_response(user), status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'refresh': ['Refresh token is required.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response(
                {'detail': 'Invalid or expired refresh token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({'detail': 'Logged out successfully.'}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        serializer = UserProfileSerializer(request.user, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = UserProfileSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class RequestEmailChangeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RequestEmailChangeSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        new_email = serializer.validated_data['new_email']

        token = signing.dumps(
            {
                'user_id': request.user.id,
                'old_email': request.user.email,
                'new_email': new_email,
            },
            salt=EMAIL_CHANGE_SALT,
        )
        verify_url = f"{settings.FRONTEND_URL.rstrip('/')}/verify-email?token={token}"
        send_mail(
            subject='BookMySeat — Verify your new email address',
            message=(
                f'Hi {request.user.full_name or request.user.email},\n\n'
                f'Click the link below to verify your new email address ({new_email}):\n'
                f'{verify_url}\n\n'
                'This link expires in 1 hour. If you did not request this change, '
                'you can safely ignore this email.'
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[new_email],
            fail_silently=False,
        )
        return Response(
            {'detail': 'Verification link sent to your new email address.'},
            status=status.HTTP_200_OK,
        )


class VerifyEmailChangeView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyEmailChangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']
        user.email = serializer.validated_data['new_email']
        user.save(update_fields=['email'])

        return Response(
            {
                'detail': 'Email address updated successfully.',
                'email': user.email,
            },
            status=status.HTTP_200_OK,
        )


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user is not None:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = (
                f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?uid={uid}&token={token}"
            )
            send_mail(
                subject='BookMySeat — Reset your password',
                message=(
                    f'Hi {user.full_name or user.email},\n\n'
                    'We received a request to reset your BookMySeat password. '
                    'Click the link below to set a new password:\n'
                    f'{reset_url}\n\n'
                    'If you did not request a password reset, you can ignore this email.'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )

        return Response(
            {
                'detail': (
                    'If an account with that email exists, a password reset link has been sent.'
                )
            },
            status=status.HTTP_200_OK,
        )


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {'detail': 'Password has been reset successfully. You can now sign in.'},
            status=status.HTTP_200_OK,
        )


def _send_otp_email(to_email, otp, action_label):
    send_mail(
        subject=f'BookMySeat — Your {action_label} OTP',
        message=(
            f'Your BookMySeat {action_label.lower()} verification code is: {otp}\n\n'
            f'This code expires in {settings.OTP_EXPIRY_SECONDS // 60} minutes. '
            'Do not share this code with anyone.'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[to_email],
        fail_silently=False,
    )


class SignupSendOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        try:
            otp = create_otp('signup', email)
        except DjangoValidationError as exc:
            return Response(
                {'detail': exc.message},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        _send_otp_email(email, otp, 'Account Registration')
        return Response(
            {'detail': 'Verification OTP sent to your email address.'},
            status=status.HTTP_200_OK,
        )


class SignupVerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SignupVerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        otp = serializer.validated_data['otp']

        try:
            verify_otp('signup', email, otp)
        except DjangoValidationError as exc:
            return Response({'otp': [exc.message]}, status=status.HTTP_400_BAD_REQUEST)

        user = serializer.save()
        return Response(
            RegisterSerializer(user).data,
            status=status.HTTP_201_CREATED,
        )


class PasswordResetSendOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user is not None:
            try:
                otp = create_otp('password_reset', email)
            except DjangoValidationError as exc:
                return Response(
                    {'detail': exc.message},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )
            _send_otp_email(user.email, otp, 'Password Reset')

        return Response(
            {'detail': 'If an account with that email exists, a password reset OTP has been sent.'},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetOTPConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        otp = serializer.validated_data['otp']
        user = User.objects.filter(email__iexact=email, is_active=True).first()

        if user is None:
            return Response(
                {'otp': ['OTP is expired or does not exist.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            verify_otp('password_reset', email, otp)
        except DjangoValidationError as exc:
            return Response({'otp': [exc.message]}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])

        return Response(
            {'detail': 'Password has been reset successfully. You can now sign in.'},
            status=status.HTTP_200_OK,
        )


class EmailChangeSendOTPView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RequestEmailChangeSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        new_email = serializer.validated_data['new_email']

        try:
            otp = create_otp('email_change', new_email)
        except DjangoValidationError as exc:
            return Response(
                {'detail': exc.message},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        _send_otp_email(new_email, otp, 'Email Change')
        return Response(
            {'detail': 'Verification OTP sent to your new email address.'},
            status=status.HTTP_200_OK,
        )


class EmailChangeVerifyOTPView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = EmailChangeVerifyOTPSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        new_email = serializer.validated_data['new_email']
        otp = serializer.validated_data['otp']

        try:
            verify_otp('email_change', new_email, otp)
        except DjangoValidationError as exc:
            return Response({'otp': [exc.message]}, status=status.HTTP_400_BAD_REQUEST)

        request.user.email = new_email
        request.user.save(update_fields=['email'])

        return Response(
            {
                'detail': 'Email address updated successfully.',
                'email': request.user.email,
            },
            status=status.HTTP_200_OK,
        )


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Password changed successfully.'}, status=status.HTTP_200_OK)


class AdminUserListView(generics.ListAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminRole]
    pagination_class = StandardPagination

    def get_queryset(self):
        queryset = User.objects.all().order_by('-created_at', '-id')
        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(email__icontains=search) | Q(full_name__icontains=search)
            )
        return queryset


class _AdminUserToggleActiveView(APIView):
    permission_classes = [IsAdminRole]
    target_active_state = True

    def post(self, request, pk):
        target_user = get_object_or_404(User, pk=pk)

        if target_user.id == request.user.id:
            return Response(
                {'detail': 'You cannot block or unblock your own account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target_user.is_active = self.target_active_state
        target_user.save(update_fields=['is_active'])

        return Response(AdminUserSerializer(target_user).data, status=status.HTTP_200_OK)


class AdminUserBlockView(_AdminUserToggleActiveView):
    target_active_state = False


class AdminUserUnblockView(_AdminUserToggleActiveView):
    target_active_state = True
