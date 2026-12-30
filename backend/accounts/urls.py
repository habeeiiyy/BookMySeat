from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    EmailChangeSendOTPView,
    EmailChangeVerifyOTPView,
    ForgotPasswordView,
    GoogleAuthView,
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmOTPView,
    PasswordResetSendOTPView,
    RegisterView,
    RequestEmailChangeView,
    ResetPasswordView,
    SignupSendOTPView,
    SignupVerifyOTPView,
    VerifyEmailChangeView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('signup/send-otp/', SignupSendOTPView.as_view(), name='auth-signup-send-otp'),
    path('signup/verify-otp/', SignupVerifyOTPView.as_view(), name='auth-signup-verify-otp'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('google/', GoogleAuthView.as_view(), name='auth-google'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('token/refresh/', TokenRefreshView.as_view(), name='auth-token-refresh'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('change-password/', ChangePasswordView.as_view(), name='auth-change-password'),
    path('request-email-change/', RequestEmailChangeView.as_view(), name='auth-request-email-change'),
    path('verify-email-change/', VerifyEmailChangeView.as_view(), name='auth-verify-email-change'),
    path('email-change/send-otp/', EmailChangeSendOTPView.as_view(), name='auth-email-change-send-otp'),
    path('email-change/verify-otp/', EmailChangeVerifyOTPView.as_view(), name='auth-email-change-verify-otp'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='auth-forgot-password'),
    path('reset-password/', ResetPasswordView.as_view(), name='auth-reset-password'),
    path('password-reset/send-otp/', PasswordResetSendOTPView.as_view(), name='auth-password-reset-send-otp'),
    path('password-reset/confirm/', PasswordResetConfirmOTPView.as_view(), name='auth-password-reset-confirm'),
]
