
from django.urls import path

from .views import (
    ReportLogListCreateAPIView,
    ReportLogDetailAPIView,
    SuperAdminDashboardAPIView,
    SystemReportsAPIView,
)

urlpatterns = [
    path(
        '',
        ReportLogListCreateAPIView.as_view(),
        name='report-list-create'
    ),

    path(
        '<int:pk>/',
        ReportLogDetailAPIView.as_view(),
        name='report-detail'
    ),
        path(
        'super-admin-dashboard/',
        SuperAdminDashboardAPIView.as_view(),
        name='super-admin-dashboard'
    ),
    path(
        'system-reports/',
        SystemReportsAPIView.as_view(),
        name='system-reports'
    ),
]
