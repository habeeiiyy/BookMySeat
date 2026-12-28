from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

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


class BusinessSubmitView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request, pk):
        business = get_object_or_404(Business, pk=pk)

        if business.owner_id != request.user.id:
            return Response(
                {'detail': 'You do not have permission to submit this business.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if business.status != Business.Status.DRAFT:
            return Response(
                {'detail': f'Only draft businesses can be submitted. Current status is "{business.status}".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        business.status = Business.Status.PENDING
        business.save(update_fields=['status'])

        serializer = BusinessRegistrationSerializer(business)
        return Response(serializer.data, status=status.HTTP_200_OK)
