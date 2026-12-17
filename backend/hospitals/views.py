
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsSuperAdmin
from .models import Hospital
from .serializers import HospitalSerializer


class HospitalListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = HospitalSerializer

    def get_permissions(self):
        # All logged-in users can view hospitals.
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        # Only Super Admin can create hospitals.
        return [IsSuperAdmin()]

    def get_queryset(self):
        # Show all hospitals to logged-in users.
        return Hospital.objects.all()


class HospitalDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = HospitalSerializer

    def get_permissions(self):
        # All logged-in users can view hospital details.
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        # Only Super Admin can update or delete hospitals.
        return [IsSuperAdmin()]

    def get_queryset(self):
        # Allow users to view details of any hospital.
        return Hospital.objects.all()
