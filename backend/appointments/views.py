
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated, BasePermission

from .models import Appointment
from .serializers import AppointmentSerializer


class AppointmentAccessPermission(BasePermission):

    allowed_roles = [
        'SUPER_ADMIN',
        'HOSPITAL_ADMIN',
        'DOCTOR',
        'PATIENT'
    ]

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        return request.user.profile.role in self.allowed_roles


class AppointmentListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated, AppointmentAccessPermission]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        if role == 'SUPER_ADMIN':
            return Appointment.objects.all()

        if role == 'HOSPITAL_ADMIN':
            return Appointment.objects.filter(
                hospital=user.profile.hospital
            )

        if role == 'DOCTOR':
            return Appointment.objects.filter(
                doctor__user=user
            )

        if role == 'PATIENT':
            return Appointment.objects.filter(
                patient__user=user
            )

        return Appointment.objects.none()


class AppointmentDetailAPIView(generics.RetrieveUpdateAPIView):

    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated, AppointmentAccessPermission]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        if role == 'SUPER_ADMIN':
            return Appointment.objects.all()

        if role == 'HOSPITAL_ADMIN':
            return Appointment.objects.filter(
                hospital=user.profile.hospital
            )

        if role == 'DOCTOR':
            return Appointment.objects.filter(
                doctor__user=user
            )

        if role == 'PATIENT':
            return Appointment.objects.filter(
                patient__user=user
            )

        return Appointment.objects.none()
