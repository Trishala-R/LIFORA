
from rest_framework import generics
from accounts.permissions import IsSuperAdmin, IsHospitalAdmin
from .models import ReportLog
from .serializers import ReportLogSerializer


class ReportLogListCreateAPIView(generics.ListCreateAPIView):

    queryset = ReportLog.objects.all()
    serializer_class = ReportLogSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin)()]

        return [IsSuperAdmin()]


class ReportLogDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    queryset = ReportLog.objects.all()
    serializer_class = ReportLogSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin)()]

        return [IsSuperAdmin()]
