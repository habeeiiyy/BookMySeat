import os

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024  # 2 MB
EMAIL_CHANGE_SALT = 'bookmyseat-email-change'
EMAIL_CHANGE_MAX_AGE_SECONDS = 3600  # 1 hour


class RegisterSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(required=True, allow_blank=False, max_length=150)
    email = serializers.EmailField(required=True)
    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
    )

    class Meta:
        model = User
        fields = (
            'id',
            'full_name',
            'email',
            'password',
            'confirm_password',
            'role',
        )
        read_only_fields = ('id', 'role')

    def validate_full_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Full name cannot be blank.')
        return cleaned

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return normalized

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})

        temp_user = User(
            full_name=attrs.get('full_name', ''),
            email=attrs.get('email', ''),
        )
        try:
            validate_password(attrs['password'], user=temp_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'password': list(exc.messages)})

        return attrs

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')

        return User.objects.create_user(
            email=validated_data['email'],
            full_name=validated_data['full_name'],
            password=password,
            role=User.Role.CUSTOMER,
        )


def build_jwt_login_response(user):
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': {
            'id': user.id,
            'full_name': user.full_name,
            'email': user.email,
            'role': user.role,
        },
    }


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password')

        user = authenticate(
            request=self.context.get('request'),
            username=email,
            password=password,
        )

        if user is None:
            raise AuthenticationFailed('Invalid email or password.')

        if not user.is_active:
            raise AuthenticationFailed('User account is disabled.')

        return build_jwt_login_response(user)


class UserProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(required=True, allow_blank=False, max_length=150)
    address = serializers.CharField(required=False, allow_blank=True, max_length=500)
    profile_image = serializers.FileField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = (
            'id',
            'full_name',
            'email',
            'role',
            'address',
            'profile_image',
            'created_at',
        )
        read_only_fields = ('id', 'email', 'role', 'created_at')

    def validate_full_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Full name cannot be blank.')
        return cleaned

    def validate_address(self, value):
        return value.strip()

    def validate_profile_image(self, value):
        if value is None:
            return None
        ext = os.path.splitext(value.name or '')[1].lower()
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise serializers.ValidationError(
                'Unsupported image format. Please upload a JPG, PNG, or WEBP image.'
            )
        content_type = getattr(value, 'content_type', '') or ''
        if content_type and not content_type.startswith('image/'):
            raise serializers.ValidationError('Uploaded file must be an image.')
        if value.size > MAX_PROFILE_IMAGE_BYTES:
            raise serializers.ValidationError('Profile image must be 2 MB or smaller.')
        return value

    def update(self, instance, validated_data):
        if 'profile_image' in validated_data and instance.profile_image:
            instance.profile_image.delete(save=False)
        return super().update(instance, validated_data)


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )
    confirm_new_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Current password is incorrect.')
        return value

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_new_password']:
            raise serializers.ValidationError(
                {'confirm_new_password': 'New passwords do not match.'}
            )

        user = self.context['request'].user
        try:
            validate_password(attrs['new_password'], user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})

        return attrs

    def save(self):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save(update_fields=['password'])
        return user


class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            'id',
            'full_name',
            'email',
            'role',
            'is_active',
            'created_at',
        )
        read_only_fields = fields


class GoogleAuthSerializer(serializers.Serializer):
    credential = serializers.CharField(required=True, allow_blank=False, write_only=True)


class SignupVerifyOTPSerializer(RegisterSerializer):
    otp = serializers.CharField(
        required=True,
        allow_blank=False,
        min_length=6,
        max_length=6,
        write_only=True,
    )

    class Meta(RegisterSerializer.Meta):
        fields = RegisterSerializer.Meta.fields + ('otp',)

    def create(self, validated_data):
        validated_data.pop('otp', None)
        return super().create(validated_data)


class PasswordResetOTPConfirmSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    otp = serializers.CharField(
        required=True,
        allow_blank=False,
        min_length=6,
        max_length=6,
        write_only=True,
    )
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )
    confirm_new_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )

    def validate_email(self, value):
        return value.strip().lower()

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_new_password']:
            raise serializers.ValidationError(
                {'confirm_new_password': 'New passwords do not match.'}
            )
        user = User.objects.filter(email__iexact=attrs['email'], is_active=True).first()
        try:
            validate_password(attrs['new_password'], user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})
        return attrs


class RequestEmailChangeSerializer(serializers.Serializer):
    new_email = serializers.EmailField(required=True)

    def validate_new_email(self, value):
        normalized = value.strip().lower()
        user = self.context['request'].user
        if normalized == user.email.lower():
            raise serializers.ValidationError(
                'New email must be different from your current email.'
            )
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return normalized


class EmailChangeVerifyOTPSerializer(RequestEmailChangeSerializer):
    otp = serializers.CharField(
        required=True,
        allow_blank=False,
        min_length=6,
        max_length=6,
        write_only=True,
    )


class VerifyEmailChangeSerializer(serializers.Serializer):
    token = serializers.CharField(required=True, allow_blank=False)

    def validate(self, attrs):
        token = attrs['token'].strip()
        try:
            payload = signing.loads(
                token,
                salt=EMAIL_CHANGE_SALT,
                max_age=EMAIL_CHANGE_MAX_AGE_SECONDS,
            )
        except signing.SignatureExpired:
            raise serializers.ValidationError({'token': 'Verification link has expired.'})
        except signing.BadSignature:
            raise serializers.ValidationError({'token': 'Invalid verification link.'})

        user_id = payload.get('user_id')
        old_email = (payload.get('old_email') or '').strip().lower()
        new_email = (payload.get('new_email') or '').strip().lower()

        user = User.objects.filter(pk=user_id, is_active=True).first()
        if user is None or user.email.lower() != old_email:
            raise serializers.ValidationError(
                {'token': 'This verification link has already been used or is no longer valid.'}
            )

        if User.objects.filter(email__iexact=new_email).exclude(pk=user.pk).exists():
            raise serializers.ValidationError({'token': 'A user with this email already exists.'})

        return {
            'token': token,
            'user': user,
            'new_email': new_email,
        }


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        return value.strip().lower()


class ResetPasswordSerializer(serializers.Serializer):
    uid = serializers.CharField(required=True, allow_blank=False)
    token = serializers.CharField(required=True, allow_blank=False)
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )
    confirm_new_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={'input_type': 'password'},
    )

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_new_password']:
            raise serializers.ValidationError(
                {'confirm_new_password': 'New passwords do not match.'}
            )

        user = None
        try:
            user_id = force_str(urlsafe_base64_decode(attrs['uid']))
            user = User.objects.filter(pk=user_id, is_active=True).first()
        except (TypeError, ValueError, OverflowError):
            user = None

        if user is None or not default_token_generator.check_token(user, attrs['token']):
            raise serializers.ValidationError(
                {'token': 'Password reset link is invalid or has expired.'}
            )

        try:
            validate_password(attrs['new_password'], user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})

        attrs['user'] = user
        return attrs

    def save(self):
        user = self.validated_data['user']
        user.set_password(self.validated_data['new_password'])
        user.save(update_fields=['password'])
        return user
