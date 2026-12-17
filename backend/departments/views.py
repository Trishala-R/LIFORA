
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsAdminRole
from .models import Department
from .serializers import DepartmentSerializer


class DepartmentListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DepartmentSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        return [IsAdminRole()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Department.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            hospital = user.profile.hospital

            if not hospital:
                return Department.objects.none()

            return Department.objects.filter(hospital=hospital)

        return Department.objects.all()

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            hospital = user.profile.hospital

            if not hospital:
                raise PermissionDenied(
                    "No hospital is assigned to this admin."
                )

            serializer.save(hospital=hospital)
        else:
            serializer.save()


class DepartmentDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DepartmentSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        return [IsAdminRole()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return Department.objects.all()

        if user.profile.role == 'HOSPITAL_ADMIN':
            hospital = user.profile.hospital

            if not hospital:
                return Department.objects.none()

            return Department.objects.filter(hospital=hospital)

        return Department.objects.all()

    def perform_update(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            hospital = user.profile.hospital

            if not hospital:
                raise PermissionDenied(
                    "No hospital is assigned to this admin."
                )

            serializer.save(hospital=hospital)
        else:
            serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            # Hospital Admins deactivate instead of permanently deleting.
            instance.is_active = False
            instance.save(update_fields=['is_active'])
        else:
            instance.delete()
