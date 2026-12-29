from django.urls import path

from .views import (
    AdminBusinessApproveView,
    AdminBusinessListView,
    AdminBusinessRejectView,
    AdminCategoryApproveView,
    AdminCategoryListView,
    AdminCategoryRejectView,
    BusinessCategoryListView,
    BusinessRegisterView,
    BusinessSubmitView,
    MyBusinessStatusView,
    OwnerDashboardView,
    PublicBusinessListView,
)

urlpatterns = [
    path('', PublicBusinessListView.as_view(), name='business-list'),
    path('categories/', BusinessCategoryListView.as_view(), name='business-category-list'),
    path('register/', BusinessRegisterView.as_view(), name='business-register'),
    path('<int:pk>/submit/', BusinessSubmitView.as_view(), name='business-submit'),
    path('my-status/', MyBusinessStatusView.as_view(), name='business-my-status'),
    path('owner/dashboard/', OwnerDashboardView.as_view(), name='business-owner-dashboard'),
    path('admin/businesses/', AdminBusinessListView.as_view(), name='admin-business-list'),
    path('admin/businesses/<int:pk>/approve/', AdminBusinessApproveView.as_view(), name='admin-business-approve'),
    path('admin/businesses/<int:pk>/reject/', AdminBusinessRejectView.as_view(), name='admin-business-reject'),
    path('admin/categories/', AdminCategoryListView.as_view(), name='admin-category-list'),
    path('admin/categories/<int:pk>/approve/', AdminCategoryApproveView.as_view(), name='admin-category-approve'),
    path('admin/categories/<int:pk>/reject/', AdminCategoryRejectView.as_view(), name='admin-category-reject'),
]
