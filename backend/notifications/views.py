
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from accounts.models import UserProfile
from hospitals.models import Hospital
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
            queryset = Notification.objects.all()
        else:
            queryset = Notification.objects.filter(user=user)

        notification_type = self.request.query_params.get('type')
        priority = self.request.query_params.get('priority')
        read_status = self.request.query_params.get('is_read')

        if notification_type:
            queryset = queryset.filter(
                notification_type=notification_type
            )

        if priority:
            queryset = queryset.filter(priority=priority)

        if read_status is not None:
            queryset = queryset.filter(
                is_read=read_status.lower() == 'true'
            )

        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        if self.request.user.profile.role != 'SUPER_ADMIN':
            raise PermissionDenied(
                "Only Super Admin can create notifications."
            )

        serializer.save(created_by=self.request.user)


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



class NotificationReadUpdateAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):

        if request.user.profile.role == 'SUPER_ADMIN':
            queryset = Notification.objects.all()
        else:
            queryset = Notification.objects.filter(
                user=request.user
            )

        try:
            notification = queryset.get(pk=pk)

        except Notification.DoesNotExist:
            return Response(
                {'error': 'Notification not found.'},
                status=404
            )

        is_read = request.data.get('is_read', True)

        if not isinstance(is_read, bool):
            return Response(
                {'error': 'is_read must be true or false.'},
                status=400
            )

        notification.is_read = is_read
        notification.save(update_fields=['is_read'])

        return Response({
            'message': 'Notification updated successfully.',
            'is_read': notification.is_read
        })


class SendAnnouncementAPIView(APIView):

    permission_classes = [IsSuperAdmin]

    def post(self, request):

        title = request.data.get('title', '').strip()
        message = request.data.get('message', '').strip()
        priority = request.data.get('priority', 'NORMAL')
        target = request.data.get('target', 'ALL')
        hospital_ids = request.data.get('hospital_ids', [])

        if not title or not message:
            return Response(
                {'error': 'Title and message are required.'},
                status=400
            )

        if len(title) > 200:
            return Response(
                {'error': 'Title cannot exceed 200 characters.'},
                status=400
            )

        if priority not in ['NORMAL', 'HIGH', 'CRITICAL']:
            return Response(
                {'error': 'Invalid priority.'},
                status=400
            )

        if target == 'ALL':
            hospitals = Hospital.objects.filter(is_active=True)

        elif target == 'SELECTED':
            if not isinstance(hospital_ids, list) or not hospital_ids:
                return Response(
                    {'error': 'Select at least one hospital.'},
                    status=400
                )

            hospitals = Hospital.objects.filter(
                id__in=hospital_ids,
                is_active=True
            )

            if hospitals.count() != len(set(hospital_ids)):
                return Response(
                    {'error': 'One or more hospitals are invalid or inactive.'},
                    status=400
                )

        else:
            return Response(
                {'error': 'Invalid announcement target.'},
                status=400
            )

        profiles = UserProfile.objects.filter(
            role='HOSPITAL_ADMIN',
            hospital__in=hospitals
        ).select_related('user', 'hospital')

        notifications = [
            Notification(
                user=profile.user,
                hospital=profile.hospital,
                created_by=request.user,
                notification_type='PLATFORM_UPDATE',
                priority=priority,
                title=title,
                message=message,
                is_announcement=True
            )
            for profile in profiles
        ]

        if not notifications:
            return Response(
                {'error': 'No hospital administrators found for the selected hospitals.'},
                status=400
            )

        Notification.objects.bulk_create(notifications)

        return Response({
            'message': 'Announcement sent successfully.',
            'recipients': len(notifications)
        }, status=201)
