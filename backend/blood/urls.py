from django.urls import path
from .views import (
    BloodDonorRegistrationAPIView,
    BloodDonorListCreateAPIView,
    BloodDonorDetailAPIView,
    BloodDonorProfileAPIView,
    BloodInventoryListCreateAPIView,
    BloodInventoryDetailAPIView,
    BloodRequestListCreateAPIView,
    BloodRequestDetailAPIView,
    BloodRequestApprovalAPIView,
    BloodRequestFulfillmentAPIView,
    BloodRequestCancellationAPIView,
    DonorResponseListCreateAPIView,
    DonorResponseDetailAPIView,
    DonationListCreateAPIView
)
urlpatterns = [
    # Blood Donors
    path('donors/', BloodDonorListCreateAPIView.as_view(), name='donor-list-create'),
    path('donors/<int:pk>/', BloodDonorDetailAPIView.as_view(), name='donor-detail'),
    path('donors/register/', BloodDonorRegistrationAPIView.as_view(), name='donor-registration'),
    path('donors/me/', BloodDonorProfileAPIView.as_view(), name='donor-profile'),

    # Blood Inventory
    path('inventory/', BloodInventoryListCreateAPIView.as_view(), name='blood-inventory-list-create'),
    path('inventory/<int:pk>/', BloodInventoryDetailAPIView.as_view(), name='blood-inventory-detail'),

    # Blood Requests
    path('requests/', BloodRequestListCreateAPIView.as_view(), name='blood-request-list-create'),
    path('requests/<int:pk>/', BloodRequestDetailAPIView.as_view(), name='blood-request-detail'),

    # Donor Responses
    path('responses/', DonorResponseListCreateAPIView.as_view(), name='donor-response-list-create'),
    path('responses/<int:pk>/', DonorResponseDetailAPIView.as_view(), name='donor-response-detail'),
    path('requests/<int:pk>/approve/', BloodRequestApprovalAPIView.as_view(), name='blood-request-approve'),
    path('requests/<int:pk>/fulfill/', BloodRequestFulfillmentAPIView.as_view(), name='blood-request-fulfill'),
    path('requests/<int:pk>/cancel/', BloodRequestCancellationAPIView.as_view(), name='blood-request-cancel'),
    # Donation History
path('donations/', DonationListCreateAPIView.as_view(), name='donation-list-create'),
]