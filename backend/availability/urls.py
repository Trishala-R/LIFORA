from django.urls import path
from .views import (
    DoctorAvailabilityListCreateAPIView,
    DoctorAvailabilityDetailAPIView
)

urlpatterns = [
    path('', DoctorAvailabilityListCreateAPIView.as_view(), name='availability-list-create'),
    path('<int:pk>/', DoctorAvailabilityDetailAPIView.as_view(), name='availability-detail'),
]