
from django.urls import path

from .views import (
    AmbulanceListCreateAPIView,
    AmbulanceDetailAPIView,
    PublicAmbulanceRequestAPIView,
    AmbulanceRequestManagementListAPIView,
    AmbulanceRequestManagementDetailAPIView,
    EmergencyIncidentListAPIView,
    EmergencyIncidentDetailAPIView,
)

urlpatterns = [
    # Ambulance management
    path(
        '',
        AmbulanceListCreateAPIView.as_view(),
        name='ambulance-list-create'
    ),
    path(
        '<int:pk>/',
        AmbulanceDetailAPIView.as_view(),
        name='ambulance-detail'
    ),

    # Public ambulance requests
    path(
        'requests/',
        PublicAmbulanceRequestAPIView.as_view(),
        name='public-ambulance-request'
    ),

    # Hospital request management
    path(
        'requests/manage/',
        AmbulanceRequestManagementListAPIView.as_view(),
        name='ambulance-request-manage-list'
    ),
    path(
        'requests/manage/<int:pk>/',
        AmbulanceRequestManagementDetailAPIView.as_view(),
        name='ambulance-request-manage-detail'
    ),

    # Emergency incident management
    path(
        'incidents/',
        EmergencyIncidentListAPIView.as_view(),
        name='emergency-incident-list'
    ),
    path(
        'incidents/<int:pk>/',
        EmergencyIncidentDetailAPIView.as_view(),
        name='emergency-incident-detail'
    ),
]
