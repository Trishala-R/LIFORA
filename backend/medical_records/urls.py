
from django.urls import path
from .views import (
    MedicalRecordListCreateAPIView,
    MedicalRecordDetailAPIView,
    PatientMedicalHistoryAPIView,
    MedicalRecordFollowUpAPIView,
)

urlpatterns = [
    path('', MedicalRecordListCreateAPIView.as_view(), name='medical-record-list-create'),
    path('patient/<int:patient_id>/', PatientMedicalHistoryAPIView.as_view(), name='patient-medical-history'),
    path('follow-ups/', MedicalRecordFollowUpAPIView.as_view(), name='medical-record-follow-ups'),
    path('<int:pk>/', MedicalRecordDetailAPIView.as_view(), name='medical-record-detail'),
]
