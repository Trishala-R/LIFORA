from django.utils import timezone
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied, ValidationError

from accounts.permissions import (
    IsSuperAdmin,
    IsHospitalAdmin,
    IsDoctor,
    IsPatient,
)

from .models import MedicalRecord
from .serializers import MedicalRecordSerializer



class MedicalRecordListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = MedicalRecordSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]

        return [IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        if role == 'SUPER_ADMIN':
            queryset = MedicalRecord.objects.all()

        elif role == 'HOSPITAL_ADMIN':
            queryset = MedicalRecord.objects.filter(
                hospital=user.profile.hospital
            )

        elif role == 'DOCTOR':
            queryset = MedicalRecord.objects.filter(
                doctor__user=user
            )

        elif role == 'PATIENT':
            queryset = MedicalRecord.objects.filter(
                patient__user=user
            )

        else:
            return MedicalRecord.objects.none()

        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)

        # Filter by doctor
        doctor_id = self.request.query_params.get('doctor')
        if doctor_id:
            queryset = queryset.filter(doctor_id=doctor_id)

        # Filter by hospital (Super Admin only)
        hospital_id = self.request.query_params.get('hospital')
        if hospital_id and role == 'SUPER_ADMIN':
            queryset = queryset.filter(hospital_id=hospital_id)

        # Filter by visit date
        visit_date = self.request.query_params.get('visit_date')
        if visit_date:
            queryset = queryset.filter(visit_date=visit_date)

        # Search diagnosis
        diagnosis = self.request.query_params.get('diagnosis')
        if diagnosis:
            queryset = queryset.filter(
                diagnosis__icontains=diagnosis
            )

        # Filter by follow-up date
        follow_up_date = self.request.query_params.get('follow_up_date')
        if follow_up_date:
            queryset = queryset.filter(
                follow_up_date=follow_up_date
            )

        return queryset.order_by('-visit_date')

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role != 'DOCTOR':
            raise PermissionDenied(
                'Only doctors can create medical records.'
            )

        doctor = user.doctor_profile
        if not doctor.is_active:
          raise PermissionDenied(
            'Inactive doctors cannot create medical records.'
        )


        serializer.save(
            doctor=doctor,
            hospital=doctor.hospital
        )



class MedicalRecordDetailAPIView(generics.RetrieveUpdateAPIView):

    serializer_class = MedicalRecordSerializer

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        if role == 'SUPER_ADMIN':
            return MedicalRecord.objects.all()

        elif role == 'HOSPITAL_ADMIN':
            return MedicalRecord.objects.filter(
                hospital=user.profile.hospital
            )

        elif role == 'DOCTOR':
            return MedicalRecord.objects.filter(
                doctor__user=user
            )

        elif role == 'PATIENT':
            return MedicalRecord.objects.filter(
                patient__user=user
            )

        return MedicalRecord.objects.none()

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient)()]

        return [(IsDoctor)()]

    def perform_update(self, serializer):
        user = self.request.user

        if serializer.instance.doctor.user != user:
            raise PermissionDenied(
                'Doctors can only update their own medical records.'
            )

        serializer.save()


class PatientMedicalHistoryAPIView(generics.ListAPIView):

    serializer_class = MedicalRecordSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin | IsDoctor | IsPatient]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role
        patient_id = self.kwargs['patient_id']

        if role == 'SUPER_ADMIN':
            return MedicalRecord.objects.filter(
                patient_id=patient_id
            )

        elif role == 'HOSPITAL_ADMIN':
            return MedicalRecord.objects.filter(
                patient_id=patient_id,
                hospital=user.profile.hospital
            )

        elif role == 'DOCTOR':
            return MedicalRecord.objects.filter(
                patient_id=patient_id,
                hospital=user.profile.hospital
            )

        elif role == 'PATIENT':
            return MedicalRecord.objects.filter(
                patient__user=user
            )

        return MedicalRecord.objects.none()


class MedicalRecordFollowUpAPIView(generics.ListAPIView):

    serializer_class = MedicalRecordSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin | IsDoctor]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = MedicalRecord.objects.filter(
            follow_up_date__gte=timezone.localdate()
        ).order_by('follow_up_date')

        if role == 'SUPER_ADMIN':
            return queryset

        elif role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                hospital=user.profile.hospital
            )

        elif role == 'DOCTOR':
            return queryset.filter(
                doctor__user=user
            )

        return MedicalRecord.objects.none()


