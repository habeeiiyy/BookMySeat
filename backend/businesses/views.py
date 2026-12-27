from rest_framework import generics
from rest_framework.permissions import AllowAny

from accounts.permissions import IsCustomer

from .models import Business, BusinessCategory
from .serializers import BusinessCategorySerializer, BusinessRegistrationSerializer


class BusinessCategoryListView(generics.ListAPIView):
    queryset = BusinessCategory.objects.filter(is_active=True).order_by('name')
    serializer_class = BusinessCategorySerializer
    permission_classes = [AllowAny]


class BusinessRegisterView(generics.CreateAPIView):
    serializer_class = BusinessRegistrationSerializer
    permission_classes = [IsCustomer]

    def perform_create(self, serializer):
        serializer.save(
            owner=self.request.user,
            status=Business.Status.DRAFT,
            is_active=True,
        )
