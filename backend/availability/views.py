
from datetime import datetime, timedelta

from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status, generics
from rest_framework.permissions import IsAuthenticated

from appointments.models import Appointment
from doctors.models import Doctor
from accounts.permissions import IsAdminRole, IsDoctor
from .models import DoctorAvailability
from .serializers import DoctorAvailabilitySerializer


class DoctorAvailabilityListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DoctorAvailabilitySerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        return [IsAdminRole() | IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        if role == 'SUPER_ADMIN':
            return DoctorAvailability.objects.all()

        if role == 'HOSPITAL_ADMIN':
            return DoctorAvailability.objects.filter(
                doctor__hospital=user.profile.hospital
            )

        if role == 'DOCTOR':
            return DoctorAvailability.objects.filter(
                doctor__user=user
            )

        return DoctorAvailability.objects.none()


class DoctorAvailabilityDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DoctorAvailabilitySerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]

        return [IsAdminRole() | IsDoctor()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        if role == 'SUPER_ADMIN':
            return DoctorAvailability.objects.all()

        if role == 'HOSPITAL_ADMIN':
            return DoctorAvailability.objects.filter(
                doctor__hospital=user.profile.hospital
            )

        if role == 'DOCTOR':
            return DoctorAvailability.objects.filter(
                doctor__user=user
            )

        return DoctorAvailability.objects.none()


class DoctorAvailableSlotsAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        doctor_id = request.query_params.get('doctor_id')
        date_value = request.query_params.get('date')

        if not doctor_id or not date_value:
            return Response(
                {'detail': 'Please provide doctor_id and date.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            appointment_date = datetime.strptime(
                date_value, '%Y-%m-%d'
            ).date()
        except ValueError:
            return Response(
                {'detail': 'Invalid date. Use YYYY-MM-DD.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if appointment_date < timezone.localdate():
            return Response(
                {'detail': 'Please select today or a future date.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            doctor = Doctor.objects.get(
                pk=doctor_id,
                is_active=True
            )
        except (Doctor.DoesNotExist, ValueError, TypeError):
            return Response(
                {'detail': 'Doctor not found or inactive.'},
                status=status.HTTP_404_NOT_FOUND
            )

        user = request.user
        role = user.profile.role

        if role == 'HOSPITAL_ADMIN':
            if doctor.hospital_id != user.profile.hospital_id:
                return Response(
                    {'detail': 'This doctor does not belong to your hospital.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        if role == 'DOCTOR' and doctor.user_id != user.id:
            return Response(
                {'detail': 'You can only view your own availability.'},
                status=status.HTTP_403_FORBIDDEN
            )

        weekday = appointment_date.strftime('%a').upper()

        schedules = DoctorAvailability.objects.filter(
            doctor=doctor,
            weekday=weekday,
            is_available=True
        ).order_by('start_time')

        if not schedules.exists():
            return Response({
                'doctor': doctor.full_name,
                'date': str(appointment_date),
                'message': 'This doctor is not scheduled on this day.',
                'available_slots': []
            })

        booked_times = set(
            Appointment.objects.filter(
                doctor=doctor,
                appointment_date=appointment_date,
                status__in=['PENDING', 'CONFIRMED']
            ).values_list('appointment_time', flat=True)
        )

        slots = []
        current_time = timezone.localtime().time()

        for schedule in schedules:
            start = datetime.combine(
                appointment_date,
                schedule.start_time
            )
            end = datetime.combine(
                appointment_date,
                schedule.end_time
            )

            while start + timedelta(
                minutes=schedule.slot_duration
            ) <= end:

                slot_time = start.time()

                is_past = (
                    appointment_date == timezone.localdate()
                    and slot_time <= current_time
                )

                if slot_time not in booked_times and not is_past:
                    slots.append({
                        'time': slot_time.strftime('%H:%M:%S'),
                        'available': True
                    })

                start += timedelta(
                    minutes=schedule.slot_duration
                )

        return Response({
            'doctor': doctor.full_name,
            'date': str(appointment_date),
            'message': (
                'Available slots retrieved successfully.'
                if slots else 'No available slots for this date.'
            ),
            'available_slots': slots
        })
