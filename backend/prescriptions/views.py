
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from django.utils import timezone
from notifications.models import Notification

from accounts.permissions import (
    IsSuperAdmin,
    IsHospitalAdmin,
    IsDoctor,
    IsPatient,
)

from .models import (
    Prescription,
    PrescriptionMedicine,
    MedicationIntake,
    MedicationCourseReport,
)

from .serializers import (
    PrescriptionSerializer,
    PrescriptionMedicineSerializer,
    MedicationIntakeSerializer,
    MedicationCourseReportSerializer,
)


class PrescriptionListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = PrescriptionSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = Prescription.objects.select_related(
            'patient', 'doctor', 'medical_record',
            'medical_record__hospital'
        ).prefetch_related('medicines')

        if role == 'SUPER_ADMIN':
            return queryset
        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                medical_record__hospital=user.profile.hospital
            )
        if role == 'DOCTOR':
            return queryset.filter(doctor__user=user)
        if role == 'PATIENT':
            return queryset.filter(patient__user=user)

        return Prescription.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        doctor = user.doctor_profile

        if not doctor.is_active:
            raise PermissionDenied(
                'Inactive doctors cannot create prescriptions.'
            )

        medical_record = serializer.validated_data['medical_record']

        if medical_record.hospital_id != doctor.hospital_id:
            raise PermissionDenied(
                'This medical record belongs to another hospital.'
            )

        prescription = serializer.save()

        Notification.objects.create(
            user=prescription.patient.user,
            notification_type='PRESCRIPTION',
            title='New Prescription Available',
            message=(
                f'Dr. {doctor.full_name} has created a new prescription '
                f'for you. Please check your prescriptions.'
            )
        )


class PrescriptionDetailAPIView(generics.RetrieveUpdateAPIView):

    serializer_class = PrescriptionSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = Prescription.objects.select_related(
            'patient', 'doctor', 'medical_record'
        )

        if role == 'SUPER_ADMIN':
            return queryset
        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                medical_record__hospital=user.profile.hospital
            )
        if role == 'DOCTOR':
            return queryset.filter(doctor__user=user)
        if role == 'PATIENT':
            return queryset.filter(patient__user=user)

        return Prescription.objects.none()

    def perform_update(self, serializer):
        user = self.request.user
        prescription = self.get_object()

        if prescription.status != 'ACTIVE':
            raise PermissionDenied(
                'Completed or cancelled prescriptions cannot be edited.'
            )

        doctor = user.doctor_profile

        if not doctor.is_active:
            raise PermissionDenied(
                'Inactive doctors cannot edit prescriptions.'
            )

        serializer.save()


class PrescriptionMedicineListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = PrescriptionMedicineSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = PrescriptionMedicine.objects.select_related(
            'prescription',
            'prescription__doctor',
            'prescription__patient',
            'prescription__medical_record',
        )

        if role == 'SUPER_ADMIN':
            return queryset
        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                prescription__medical_record__hospital=user.profile.hospital
            )
        if role == 'DOCTOR':
            return queryset.filter(prescription__doctor__user=user)
        if role == 'PATIENT':
            return queryset.filter(prescription__patient__user=user)

        return PrescriptionMedicine.objects.none()

    def perform_create(self, serializer):
        prescription = serializer.validated_data['prescription']
        doctor = self.request.user.doctor_profile

        if not doctor.is_active:
            raise PermissionDenied(
                'Inactive doctors cannot add medicines.'
            )

        if prescription.status != 'ACTIVE':
            raise PermissionDenied(
                'Medicines can only be added to active prescriptions.'
            )

        serializer.save()


class PrescriptionMedicineDetailAPIView(generics.RetrieveUpdateAPIView):

    serializer_class = PrescriptionMedicineSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = PrescriptionMedicine.objects.select_related(
            'prescription',
            'prescription__doctor',
            'prescription__patient',
            'prescription__medical_record',
        )

        if role == 'SUPER_ADMIN':
            return queryset
        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                prescription__medical_record__hospital=user.profile.hospital
            )
        if role == 'DOCTOR':
            return queryset.filter(prescription__doctor__user=user)
        if role == 'PATIENT':
            return queryset.filter(prescription__patient__user=user)

        return PrescriptionMedicine.objects.none()

    def perform_update(self, serializer):
        doctor = self.request.user.doctor_profile
        medicine = self.get_object()

        if not doctor.is_active:
            raise PermissionDenied(
                'Inactive doctors cannot edit medicines.'
            )

        if medicine.prescription.status != 'ACTIVE':
            raise PermissionDenied(
                'Medicines in completed or cancelled prescriptions cannot be edited.'
            )

        serializer.save()


class MedicationIntakeListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = MedicationIntakeSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsPatient()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = MedicationIntake.objects.select_related(
            'patient',
            'prescription_medicine',
            'prescription_medicine__prescription',
            'prescription_medicine__prescription__doctor',
            'prescription_medicine__prescription__medical_record',
        )

        if role == 'SUPER_ADMIN':
            return queryset

        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                prescription_medicine__prescription__medical_record__hospital=
                user.profile.hospital
            )

        if role == 'DOCTOR':
            return queryset.filter(
                prescription_medicine__prescription__doctor__user=user
            )

        if role == 'PATIENT':
            return queryset.filter(patient__user=user)

        return MedicationIntake.objects.none()

    def perform_create(self, serializer):
        medicine = serializer.validated_data['prescription_medicine']

        serializer.save(
            patient=medicine.prescription.patient
        )


class MedicationIntakeDetailAPIView(generics.RetrieveUpdateAPIView):

    serializer_class = MedicationIntakeSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsPatient()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = MedicationIntake.objects.select_related(
            'patient',
            'prescription_medicine',
            'prescription_medicine__prescription',
            'prescription_medicine__prescription__doctor',
            'prescription_medicine__prescription__medical_record',
        )

        if role == 'SUPER_ADMIN':
            return queryset

        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                prescription_medicine__prescription__medical_record__hospital=
                user.profile.hospital
            )

        if role == 'DOCTOR':
            return queryset.filter(
                prescription_medicine__prescription__doctor__user=user
            )

        if role == 'PATIENT':
            return queryset.filter(patient__user=user)

        return MedicationIntake.objects.none()

    def perform_update(self, serializer):
        intake = self.get_object()

        if intake.prescription_medicine.prescription.status != 'ACTIVE':
            raise PermissionDenied(
                'Medication intake cannot be updated for an inactive prescription.'
            )

        serializer.save()

class MedicationCourseReportListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = MedicationCourseReportSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsPatient()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = MedicationCourseReport.objects.select_related(
            'patient',
            'prescription_medicine',
            'prescription_medicine__prescription',
            'prescription_medicine__prescription__doctor',
            'prescription_medicine__prescription__medical_record',
        )

        if role == 'SUPER_ADMIN':
            return queryset

        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                prescription_medicine__prescription__medical_record__hospital=
                user.profile.hospital
            )

        if role == 'DOCTOR':
            return queryset.filter(
                prescription_medicine__prescription__doctor__user=user
            )

        if role == 'PATIENT':
            return queryset.filter(patient__user=user)

        return MedicationCourseReport.objects.none()

    def perform_create(self, serializer):
        medicine = serializer.validated_data['prescription_medicine']

        serializer.save(
            patient=medicine.prescription.patient,
            status='PENDING',
            doctor_notes=''
        )


class MedicationCourseReportDetailAPIView(generics.RetrieveUpdateAPIView):

    serializer_class = MedicationCourseReportSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]
        return [IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = MedicationCourseReport.objects.select_related(
            'patient',
            'prescription_medicine',
            'prescription_medicine__prescription',
            'prescription_medicine__prescription__doctor',
            'prescription_medicine__prescription__medical_record',
        )

        if role == 'SUPER_ADMIN':
            return queryset

        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                prescription_medicine__prescription__medical_record__hospital=
                user.profile.hospital
            )

        if role == 'DOCTOR':
            return queryset.filter(
                prescription_medicine__prescription__doctor__user=user
            )

        if role == 'PATIENT':
            return queryset.filter(patient__user=user)

        return MedicationCourseReport.objects.none()

    def perform_update(self, serializer):
        user = self.request.user
        report = self.get_object()
        doctor = user.doctor_profile

        if not doctor.is_active:
            raise PermissionDenied(
                'Inactive doctors cannot review completion reports.'
            )

        if report.status != 'PENDING':
            raise PermissionDenied(
                'This completion report has already been reviewed.'
            )

        if report.prescription_medicine.prescription.doctor_id != doctor.id:
            raise PermissionDenied(
                'You can only review reports for your own prescriptions.'
            )

        if serializer.validated_data.get('status') not in [
            'CONFIRMED',
            'REJECTED',
        ]:
            raise PermissionDenied(
                'Please confirm or reject the completion report.'
            )

        serializer.save(reviewed_at=timezone.now())
