
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from accounts.permissions import (
    IsSuperAdmin,
    IsHospitalAdmin,
    IsDoctor,
    IsPatient,
    IsBloodDonor
)
from .models import Notification
from .serializers import NotificationSerializer


class NotificationListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = NotificationSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [
                (
                    IsSuperAdmin |
                    IsHospitalAdmin |
                    IsDoctor |
                    IsPatient |
                    IsBloodDonor
                )()
            ]

        return [IsSuperAdmin()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Notification.objects.all()

        return Notification.objects.filter(user=user)

    def perform_create(self, serializer):
        if self.request.user.profile.role != 'SUPER_ADMIN':
            raise PermissionDenied(
                "Only Super Admin can create notifications."
            )

        serializer.save()


class NotificationDetailAPIView(generics.RetrieveUpdateAPIView):

    serializer_class = NotificationSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [
                (
                    IsSuperAdmin |
                    IsHospitalAdmin |
                    IsDoctor |
                    IsPatient |
                    IsBloodDonor
                )()
            ]

        return [IsSuperAdmin()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Notification.objects.all()

        return Notification.objects.filter(user=user)
