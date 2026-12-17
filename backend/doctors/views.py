
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsAdminRole
from .models import Doctor
from .serializers import DoctorSerializer


class DoctorListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DoctorSerializer

    # Allow authenticated users to view doctors.
    # Only admins can create doctors.
    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        return [IsAdminRole()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Doctor.objects.filter(is_active=True)

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Doctor.objects.filter(
                    hospital=user.profile.hospital,
                )

            return Doctor.objects.none()

        # Patients and other authenticated users
        # can view active doctors.
        return Doctor.objects.filter(is_active=True)



class DoctorDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DoctorSerializer

    # Allow authenticated users to view doctor details.
    # Only admins can update or deactivate doctors.
    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        return [IsAdminRole()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Doctor.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Doctor.objects.filter(
                    hospital=user.profile.hospital
                )

            return Doctor.objects.none()

        # Other authenticated users can view active doctors only.
        return Doctor.objects.filter(is_active=True)

    def perform_update(self, serializer):
        doctor = serializer.save()

        if 'is_active' in serializer.validated_data and doctor.user:
            doctor.user.is_active = doctor.is_active
            doctor.user.save(update_fields=['is_active'])

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.is_available = False

        instance.save(
            update_fields=['is_active', 'is_available']
        )

        if instance.user:
            instance.user.is_active = False
            instance.user.save(update_fields=['is_active'])

