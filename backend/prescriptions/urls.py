from django.urls import path

from .views import (
    PrescriptionListCreateAPIView,
    PrescriptionDetailAPIView,
    PrescriptionMedicineListCreateAPIView,
    PrescriptionMedicineDetailAPIView,
    MedicationIntakeListCreateAPIView,
    MedicationIntakeDetailAPIView,
    MedicationCourseReportListCreateAPIView,
    MedicationCourseReportDetailAPIView,
)

urlpatterns = [
    path('', PrescriptionListCreateAPIView.as_view(), name='prescription-list-create'),
    path('<int:pk>/', PrescriptionDetailAPIView.as_view(), name='prescription-detail'),

    path('medicines/', PrescriptionMedicineListCreateAPIView.as_view(), name='medicine-list-create'),
    path('medicines/<int:pk>/', PrescriptionMedicineDetailAPIView.as_view(), name='medicine-detail'),

    path('medication-intakes/', MedicationIntakeListCreateAPIView.as_view(), name='medication-intake-list-create'),
    path('medication-intakes/<int:pk>/', MedicationIntakeDetailAPIView.as_view(), name='medication-intake-detail'),
    path('medication-course-reports/',MedicationCourseReportListCreateAPIView.as_view(),name='medication-course-report-list-create'),
    path('medication-course-reports/<int:pk>/', MedicationCourseReportDetailAPIView.as_view(), name='medication-course-report-detail'),
]