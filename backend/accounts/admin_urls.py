from django.urls import path

from .views import AdminUserBlockView, AdminUserListView, AdminUserUnblockView

urlpatterns = [
    path('users/', AdminUserListView.as_view(), name='admin-user-list'),
    path('users/<int:pk>/block/', AdminUserBlockView.as_view(), name='admin-user-block'),
    path('users/<int:pk>/unblock/', AdminUserUnblockView.as_view(), name='admin-user-unblock'),
]
