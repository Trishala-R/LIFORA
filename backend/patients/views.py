
from rest_framework import generics
from rest_framework.permissions import AllowAny

from accounts.permissions import IsAdminRole
from .models import Patient
from .serializers import (
    PatientSerializer,
    PatientRegistrationSerializer
)


class PatientRegistrationAPIView(generics.CreateAPIView):

    queryset = Patient.objects.all()
    serializer_class = PatientRegistrationSerializer
    permission_classes = [AllowAny]


class PatientListCreateAPIView(generics.ListAPIView):

    serializer_class = PatientSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Patient.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Patient.objects.filter(
                    appointments__hospital=user.profile.hospital
                ).distinct()

        return Patient.objects.none()


class PatientDetailAPIView(generics.RetrieveAPIView):

    serializer_class = PatientSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Patient.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Patient.objects.filter(
                    appointments__hospital=user.profile.hospital
                ).distinct()

        return Patient.objects.none()
