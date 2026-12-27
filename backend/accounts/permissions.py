from rest_framework.permissions import BasePermission

from .models import User


class IsCustomer(BasePermission):
    message = 'Customer access is required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.CUSTOMER
        )


class IsBusinessOwner(BasePermission):
    message = 'Business owner access is required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.BUSINESS_OWNER
        )


class IsAdminRole(BasePermission):
    message = 'Admin access is required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.ADMIN
        )
