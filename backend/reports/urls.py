
from django.urls import path

from .views import (
    ReportLogListCreateAPIView,
    ReportLogDetailAPIView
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
]
