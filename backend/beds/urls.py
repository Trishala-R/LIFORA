from django.urls import path
from .views import (
    BedListCreateAPIView,
    BedDetailAPIView
)

urlpatterns = [
    path('', BedListCreateAPIView.as_view(), name='bed-list-create'),
    path('<int:pk>/', BedDetailAPIView.as_view(), name='bed-detail'),
]