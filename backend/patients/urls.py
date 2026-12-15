
from django.urls import path
from .views import (
    PatientRegistrationAPIView,
    PatientListCreateAPIView,
    PatientDetailAPIView
)

urlpatterns = [

    path(
        'register/',
        PatientRegistrationAPIView.as_view(),
        name='patient-register'
    ),

    path(
        '',
        PatientListCreateAPIView.as_view(),
        name='patient-list-create'
    ),

    path(
        '<int:pk>/',
        PatientDetailAPIView.as_view(),
        name='patient-detail'
    ),
]
