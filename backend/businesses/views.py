from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsCustomer

from .models import Business, BusinessCategory
from .permissions import HasApprovedBusiness
from .serializers import (
    BusinessCategorySerializer,
    BusinessRegistrationSerializer,
    OwnerBusinessDetailSerializer,
    PublicBusinessSerializer,
)


class PublicBusinessListView(generics.ListAPIView):
    serializer_class = PublicBusinessSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = (
            Business.objects.select_related('category')
            .filter(
                status=Business.Status.APPROVED,
                is_active=True,
                category__is_active=True,
            )
            .order_by('-created_at', 'id')
        )

        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(city__icontains=search)
                | Q(category__name__icontains=search)
            )

        category = self.request.query_params.get('category', '').strip()
        if category and category.lower() != 'all':
            if category.isdigit():
                queryset = queryset.filter(category_id=int(category))
            else:
                queryset = queryset.filter(category__name__icontains=category)

        city = self.request.query_params.get('city', '').strip()
        if city:
            queryset = queryset.filter(city__icontains=city)

        return queryset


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


class MyBusinessStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        approved = (
            Business.objects.select_related('category')
            .filter(owner=request.user, status=Business.Status.APPROVED, is_active=True)
            .order_by('-created_at', '-id')
            .first()
        )
        if approved:
            return Response(
                {
                    'state': 'approved',
                    'business': OwnerBusinessDetailSerializer(approved).data,
                },
                status=status.HTTP_200_OK,
            )

        pending = (
            Business.objects.select_related('category')
            .filter(owner=request.user, status=Business.Status.PENDING)
            .order_by('-created_at', '-id')
            .first()
        )
        if pending:
            return Response(
                {
                    'state': 'pending',
                    'business': OwnerBusinessDetailSerializer(pending).data,
                },
                status=status.HTTP_200_OK,
            )

        return Response({'state': 'none', 'business': None}, status=status.HTTP_200_OK)


class OwnerDashboardView(APIView):
    permission_classes = [HasApprovedBusiness]

    def get(self, request):
        business = (
            Business.objects.select_related('category')
            .filter(owner=request.user, status=Business.Status.APPROVED, is_active=True)
            .order_by('-created_at', '-id')
            .first()
        )
        return Response(
            OwnerBusinessDetailSerializer(business).data,
            status=status.HTTP_200_OK,
        )
