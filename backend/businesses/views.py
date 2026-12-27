from rest_framework import generics

from accounts.permissions import IsCustomer

from .models import Business
from .serializers import BusinessRegistrationSerializer


class BusinessRegisterView(generics.CreateAPIView):
    serializer_class = BusinessRegistrationSerializer
    permission_classes = [IsCustomer]

    def perform_create(self, serializer):
        serializer.save(
            owner=self.request.user,
            status=Business.Status.DRAFT,
            is_active=True,
        )
