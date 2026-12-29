from rest_framework.permissions import BasePermission

from .models import Business


class HasApprovedBusiness(BasePermission):
    message = 'An approved business is required to access this resource.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and Business.objects.filter(
                owner=request.user,
                status=Business.Status.APPROVED,
                is_active=True,
            ).exists()
        )
