
from rest_framework import generics
from accounts.permissions import IsAdminRole
from .models import Doctor
from .serializers import DoctorSerializer


class DoctorListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DoctorSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Doctor.objects.filter(is_active=True)

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Doctor.objects.filter(
                    hospital=user.profile.hospital,
                    is_active=True
                )

        return Doctor.objects.none()


class DoctorDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DoctorSerializer
    permission_classes = [IsAdminRole]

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

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.is_available = False
        instance.save(update_fields=['is_active', 'is_available'])

        if instance.user:
            instance.user.is_active = False
            instance.user.save(update_fields=['is_active'])