from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    EmailChangeSendOTPView,
    EmailChangeVerifyOTPView,
    GoogleAuthView,
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmOTPView,
    PasswordResetSendOTPView,
    RegisterView,
    SignupSendOTPView,
    SignupVerifyOTPView,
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
    path('email-change/send-otp/', EmailChangeSendOTPView.as_view(), name='auth-email-change-send-otp'),
    path('email-change/verify-otp/', EmailChangeVerifyOTPView.as_view(), name='auth-email-change-verify-otp'),
    path('password-reset/send-otp/', PasswordResetSendOTPView.as_view(), name='auth-password-reset-send-otp'),
    path('password-reset/confirm/', PasswordResetConfirmOTPView.as_view(), name='auth-password-reset-confirm'),
]
