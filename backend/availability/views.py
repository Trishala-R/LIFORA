
from rest_framework import generics
from accounts.permissions import IsAdminRole
from .models import DoctorAvailability
from .serializers import DoctorAvailabilitySerializer


class DoctorAvailabilityListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DoctorAvailabilitySerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return DoctorAvailability.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return DoctorAvailability.objects.filter(
                    doctor__hospital=user.profile.hospital
                )

        return DoctorAvailability.objects.none()


class DoctorAvailabilityDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DoctorAvailabilitySerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return DoctorAvailability.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return DoctorAvailability.objects.filter(
                    doctor__hospital=user.profile.hospital
                )

        return DoctorAvailability.objects.none()
