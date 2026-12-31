from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsCustomer
from config.pagination import StandardPagination

from .models import Business, BusinessCategory
from .permissions import HasApprovedBusiness
from .serializers import (
    AdminBusinessSerializer,
    AdminCategorySerializer,
    BusinessCategorySerializer,
    BusinessRegistrationSerializer,
    OwnerBusinessDetailSerializer,
    PublicBusinessSerializer,
)


class PublicBusinessListView(generics.ListAPIView):
    serializer_class = PublicBusinessSerializer
    permission_classes = [AllowAny]
    pagination_class = StandardPagination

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

        draft = (
            Business.objects.select_related('category')
            .filter(owner=request.user, status=Business.Status.DRAFT)
            .order_by('-created_at', '-id')
            .first()
        )
        if draft:
            return Response(
                {
                    'state': 'draft',
                    'business': OwnerBusinessDetailSerializer(draft).data,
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


class AdminBusinessListView(generics.ListAPIView):
    serializer_class = AdminBusinessSerializer
    permission_classes = [IsAdminRole]
    pagination_class = StandardPagination

    def get_queryset(self):
        queryset = Business.objects.select_related('owner', 'category').order_by(
            '-created_at', '-id'
        )
        biz_status = self.request.query_params.get('status', '').strip().lower()
        if biz_status and biz_status != 'all':
            queryset = queryset.filter(status=biz_status)

        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(city__icontains=search)
                | Q(owner__full_name__icontains=search)
                | Q(owner__email__icontains=search)
            )
        return queryset


class AdminBusinessApproveView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        business = get_object_or_404(
            Business.objects.select_related('owner', 'category'),
            pk=pk,
        )
        if business.status != Business.Status.PENDING:
            return Response(
                {
                    'detail': (
                        f'Only pending businesses can be approved. '
                        f'Current status is "{business.status}".'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if business.category and not business.category.is_active:
            business.category.is_active = True
            business.category.approved_by = request.user
            business.category.approved_at = timezone.now()
            business.category.save(update_fields=['is_active', 'approved_by', 'approved_at'])

        business.status = Business.Status.APPROVED
        business.rejection_reason = None
        business.is_active = True
        business.save(update_fields=['status', 'rejection_reason', 'is_active'])

        return Response(
            AdminBusinessSerializer(business).data,
            status=status.HTTP_200_OK,
        )


class AdminBusinessRejectView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        business = get_object_or_404(
            Business.objects.select_related('owner', 'category'),
            pk=pk,
        )
        if business.status != Business.Status.PENDING:
            return Response(
                {
                    'detail': (
                        f'Only pending businesses can be rejected. '
                        f'Current status is "{business.status}".'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        reason = (request.data.get('rejection_reason') or '').strip()
        if not reason:
            return Response(
                {'rejection_reason': ['Rejection reason is required.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        business.status = Business.Status.REJECTED
        business.rejection_reason = reason
        business.save(update_fields=['status', 'rejection_reason'])

        return Response(
            AdminBusinessSerializer(business).data,
            status=status.HTTP_200_OK,
        )


class AdminCategoryListView(generics.ListAPIView):
    serializer_class = AdminCategorySerializer
    permission_classes = [IsAdminRole]
    pagination_class = StandardPagination

    def get_queryset(self):
        queryset = BusinessCategory.objects.select_related('approved_by').order_by('name')
        filter_mode = self.request.query_params.get('status', 'pending').strip().lower()
        if filter_mode == 'pending':
            queryset = queryset.filter(is_active=False, approved_by__isnull=True)
        elif filter_mode == 'active':
            queryset = queryset.filter(is_active=True)
        return queryset


class AdminCategoryApproveView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        category = get_object_or_404(BusinessCategory, pk=pk)
        category.is_active = True
        category.approved_by = request.user
        category.approved_at = timezone.now()
        category.save(update_fields=['is_active', 'approved_by', 'approved_at'])

        return Response(
            AdminCategorySerializer(category).data,
            status=status.HTTP_200_OK,
        )


class AdminCategoryRejectView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        category = get_object_or_404(BusinessCategory, pk=pk)
        if category.businesses.exists():
            category.is_active = False
            category.approved_by = None
            category.approved_at = None
            category.save(update_fields=['is_active', 'approved_by', 'approved_at'])
            return Response(
                AdminCategorySerializer(category).data,
                status=status.HTTP_200_OK,
            )

        category.delete()
        return Response(
            {'detail': 'Category request rejected and removed.'},
            status=status.HTTP_200_OK,
        )
