from rest_framework import generics
from rest_framework.permissions import BasePermission

from accounts.permissions import IsSuperAdmin, IsHospitalAdmin, IsDoctor
from .models import EmergencyCase
from .serializers import EmergencyCaseSerializer


class EmergencyCaseListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = EmergencyCaseSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor)()]
        return [(IsSuperAdmin | IsHospitalAdmin)()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return EmergencyCase.objects.all()

        elif user.profile.role == 'HOSPITAL_ADMIN':
            return EmergencyCase.objects.filter(
                hospital=user.profile.hospital
            )

        elif user.profile.role == 'DOCTOR':
            return EmergencyCase.objects.filter(
                assigned_doctor__user=user
            )

        return EmergencyCase.objects.none()

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            serializer.save(hospital=user.profile.hospital)
        else:
            serializer.save()


class EmergencyCaseDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = EmergencyCaseSerializer

    def get_permissions(self):
        return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor)()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return EmergencyCase.objects.all()

        elif user.profile.role == 'HOSPITAL_ADMIN':
            return EmergencyCase.objects.filter(
                hospital=user.profile.hospital
            )

        elif user.profile.role == 'DOCTOR':
            return EmergencyCase.objects.filter(
                assigned_doctor__user=user
            )

        return EmergencyCase.objects.none()