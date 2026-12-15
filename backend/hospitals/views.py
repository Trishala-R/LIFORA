
from rest_framework import generics
from accounts.permissions import IsAdminRole, IsSuperAdmin
from .models import Hospital
from .serializers import HospitalSerializer


class HospitalListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = HospitalSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAdminRole()]
        return [IsSuperAdmin()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Hospital.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Hospital.objects.filter(
                    id=user.profile.hospital.id
                )

        return Hospital.objects.none()


class HospitalDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = HospitalSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAdminRole()]
        return [IsSuperAdmin()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Hospital.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Hospital.objects.filter(
                    id=user.profile.hospital.id
                )

        return Hospital.objects.none()
