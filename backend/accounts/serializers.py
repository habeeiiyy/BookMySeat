import os

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024  # 2 MB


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
    address = serializers.CharField(required=False, allow_blank=True, allow_null=True, max_length=500)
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
        if value is None:
            return ''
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
        if user.check_password(attrs['new_password']):
            raise serializers.ValidationError(
                {'new_password': 'New password must be different from your current password.'}
            )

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
        if user is not None and user.check_password(attrs['new_password']):
            raise serializers.ValidationError(
                {'new_password': 'New password must be different from your current password.'}
            )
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


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        return value.strip().lower()
