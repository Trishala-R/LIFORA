from django.urls import path
from .views import (
    EmergencyCaseListCreateAPIView,
    EmergencyCaseDetailAPIView
)

urlpatterns = [
    path('', EmergencyCaseListCreateAPIView.as_view(), name='emergency-list-create'),
    path('<int:pk>/', EmergencyCaseDetailAPIView.as_view(), name='emergency-detail'),
]