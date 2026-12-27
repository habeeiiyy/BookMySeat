from django.urls import path

from .views import BusinessRegisterView

urlpatterns = [
    path('register/', BusinessRegisterView.as_view(), name='business-register'),
]
