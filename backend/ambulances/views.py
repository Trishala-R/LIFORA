
from django.db import transaction
from rest_framework import generics
from rest_framework.exceptions import ValidationError

from accounts.permissions import (
    IsSuperAdmin,
    IsHospitalAdmin,
    IsDoctor,
    IsPatient,
)

from .models import Ambulance, AmbulanceRequest, EmergencyIncident
from .serializers import (
    AmbulanceSerializer,
    AmbulanceRequestSerializer,
    AmbulanceRequestManagementSerializer,
    EmergencyIncidentSerializer,
)


class AmbulanceListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = AmbulanceSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor)()]
        return [(IsSuperAdmin | IsHospitalAdmin)()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Ambulance.objects.all()

        elif user.profile.role in ['HOSPITAL_ADMIN', 'DOCTOR']:
            return Ambulance.objects.filter(
                hospital=user.profile.hospital
            )

        return Ambulance.objects.none()

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            serializer.save(hospital=user.profile.hospital)
        else:
            serializer.save()


class AmbulanceDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AmbulanceSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor)()]
        return [(IsSuperAdmin | IsHospitalAdmin)()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Ambulance.objects.all()

        elif user.profile.role in ['HOSPITAL_ADMIN', 'DOCTOR']:
            return Ambulance.objects.filter(
                hospital=user.profile.hospital
            )

        return Ambulance.objects.none()

    def perform_destroy(self, instance):
        if instance.status == 'ON_TRIP' or instance.assigned_emergency:
            raise ValidationError({
                'detail':
                    'Ambulances on a trip or assigned to an emergency cannot be deleted.'
            })

        instance.delete()


class PublicAmbulanceRequestAPIView(generics.ListCreateAPIView):
    serializer_class = AmbulanceRequestSerializer
    permission_classes = [IsPatient]

    def get_queryset(self):
        return AmbulanceRequest.objects.filter(
            patient=self.request.user.patient_profile
        ).order_by('-created_at')

    def perform_create(self, serializer):
        user = self.request.user

        hospital = serializer.validated_data.get('hospital')

        if not hospital:
            raise ValidationError({
                'hospital':
                    'Please select a hospital for the ambulance request.'
            })

        incident = EmergencyIncident.objects.create(
            hospital=hospital,
            emergency_type=serializer.validated_data['emergency_type'],
            location=serializer.validated_data['location'],
        )

        serializer.save(
            patient=user.patient_profile,
            incident=incident
        )


class AmbulanceRequestManagementListAPIView(generics.ListAPIView):
    serializer_class = AmbulanceRequestManagementSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return AmbulanceRequest.objects.all()

        return AmbulanceRequest.objects.filter(
            hospital=user.profile.hospital
        )


class AmbulanceRequestManagementDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = AmbulanceRequestManagementSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return AmbulanceRequest.objects.all()

        return AmbulanceRequest.objects.filter(
            hospital=user.profile.hospital
        )

    @transaction.atomic
    def perform_update(self, serializer):
        request_obj = serializer.instance

        old_status = request_obj.status
        old_ambulance = request_obj.ambulance

        new_status = serializer.validated_data.get(
            'status', old_status
        )

        new_ambulance = serializer.validated_data.get(
            'ambulance', old_ambulance
        )

        if old_status == 'DISPATCHED' and new_ambulance != old_ambulance:
            raise ValidationError({
                'ambulance':
                    'Ambulance cannot be changed after dispatch.'
            })

        if new_status == 'DISPATCHED':
            if not new_ambulance:
                raise ValidationError({
                    'ambulance':
                        'Assign an ambulance before dispatch.'
                })

            if old_status != 'DISPATCHED':
                if new_ambulance.status != 'AVAILABLE':
                    raise ValidationError({
                        'ambulance':
                            'This ambulance is not available.'
                    })

        instance = serializer.save()
        incident = instance.incident

        if instance.status == 'DISPATCHED':
            ambulance = instance.ambulance
            ambulance.status = 'ON_TRIP'
            ambulance.save(update_fields=['status'])

        elif instance.status in ['COMPLETED', 'CANCELLED']:
            ambulance = instance.ambulance

            if ambulance and ambulance.status == 'ON_TRIP':
                ambulance.status = 'AVAILABLE'
                ambulance.save(update_fields=['status'])

        if incident:
            incident.ambulances_assigned = (
                AmbulanceRequest.objects.filter(
                    incident=incident,
                    ambulance__isnull=False
                ).exclude(status='CANCELLED').count()
            )

            incident.ambulances_dispatched = (
                AmbulanceRequest.objects.filter(
                    incident=incident,
                    status='DISPATCHED'
                ).count()
            )

            if incident.ambulances_dispatched >= incident.ambulances_required:
                incident.status = 'RESPONDING'

            elif incident.status == 'RESPONDING':
                incident.status = 'CONFIRMED'

            incident.save(update_fields=[
                'ambulances_assigned',
                'ambulances_dispatched',
                'status'
            ])


class EmergencyIncidentListAPIView(generics.ListCreateAPIView):
    serializer_class = EmergencyIncidentSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return EmergencyIncident.objects.all()

        return EmergencyIncident.objects.filter(
            hospital=user.profile.hospital
        )

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            serializer.save(hospital=user.profile.hospital)
        else:
            serializer.save()


class EmergencyIncidentDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = EmergencyIncidentSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return EmergencyIncident.objects.all()

        return EmergencyIncident.objects.filter(
            hospital=user.profile.hospital
        )
