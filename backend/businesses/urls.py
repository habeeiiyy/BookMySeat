from django.urls import path

from .views import BusinessCategoryListView, BusinessRegisterView, BusinessSubmitView

urlpatterns = [
    path('categories/', BusinessCategoryListView.as_view(), name='business-category-list'),
    path('register/', BusinessRegisterView.as_view(), name='business-register'),
    path('<int:pk>/submit/', BusinessSubmitView.as_view(), name='business-submit'),
]
