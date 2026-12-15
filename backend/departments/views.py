
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from accounts.permissions import IsAdminRole
from .models import Department
from .serializers import DepartmentSerializer


class DepartmentListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DepartmentSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Department.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Department.objects.filter(
                    hospital=user.profile.hospital
                )

        return Department.objects.none()

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            if not user.profile.hospital:
                raise PermissionDenied(
                    "No hospital is assigned to this admin."
                )

            serializer.save(hospital=user.profile.hospital)
        else:
            serializer.save()


class DepartmentDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DepartmentSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Department.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            if user.profile.hospital:
                return Department.objects.filter(
                    hospital=user.profile.hospital
                )

        return Department.objects.none()

    def perform_update(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            if not user.profile.hospital:
                raise PermissionDenied(
                    "No hospital is assigned to this admin."
                )

            serializer.save(hospital=user.profile.hospital)
        else:
            serializer.save()
