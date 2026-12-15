from rest_framework import generics
from accounts.permissions import IsSuperAdmin, IsHospitalAdmin, IsDoctor
from .models import Bed
from .serializers import BedSerializer
from rest_framework.exceptions import ValidationError


class BedListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = BedSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor)()]
        return [(IsSuperAdmin | IsHospitalAdmin)()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Bed.objects.all()

        elif user.profile.role == 'HOSPITAL_ADMIN':
            return Bed.objects.filter(hospital=user.profile.hospital)

        elif user.profile.role == 'DOCTOR':
            return Bed.objects.filter(hospital=user.profile.hospital)

        return Bed.objects.none()

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            serializer.save(hospital=user.profile.hospital)
        else:
            serializer.save()


class BedDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = BedSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsSuperAdmin | IsHospitalAdmin | IsDoctor)()]
        return [(IsSuperAdmin | IsHospitalAdmin)()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Bed.objects.all()

        elif user.profile.role == 'HOSPITAL_ADMIN':
            return Bed.objects.filter(hospital=user.profile.hospital)

        elif user.profile.role == 'DOCTOR':
            return Bed.objects.filter(hospital=user.profile.hospital)

        return Bed.objects.none()

    def perform_destroy(self, instance):
        if instance.status == 'OCCUPIED' or instance.patient:
            raise ValidationError({
                'detail': 'Occupied beds or beds with assigned patients cannot be deleted.'
            })

        instance.delete()