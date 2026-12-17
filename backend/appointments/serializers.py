
from rest_framework import serializers
from django.utils import timezone
from datetime import datetime, timedelta

from .models import Appointment
from availability.models import DoctorAvailability


class AppointmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Appointment
        fields = '__all__'
        read_only_fields = ['id', 'created_at']
        extra_kwargs = {
        'patient': {'required': False}
    }

    def validate(self, attrs):

        instance = self.instance

        doctor = attrs.get(
            'doctor',
            instance.doctor if instance else None
        )

        hospital = attrs.get(
            'hospital',
            instance.hospital if instance else None
        )

        appointment_date = attrs.get(
            'appointment_date',
            instance.appointment_date if instance else None
        )

        appointment_time = attrs.get(
            'appointment_time',
            instance.appointment_time if instance else None
        )

        patient = attrs.get(
            'patient',
            instance.patient if instance else None
        )

        request = self.context.get('request')

        role = None

        if request and request.user.is_authenticated:
            role = request.user.profile.role

        # Automatically assign the logged-in patient
        if role == 'PATIENT' and not instance:
            patient_profile = getattr(
                request.user,
                'patient_profile',
                None
            )

            if not patient_profile:
                raise serializers.ValidationError({
                    'patient': 'No patient profile is linked to your account.'
                })

            attrs['patient'] = patient_profile
            patient = patient_profile

        # Patient ownership validation
        if role == 'PATIENT':
            if patient and patient.user_id != request.user.id:
                raise serializers.ValidationError({
                    'patient': 'You can book appointments only for yourself.'
                })

        # Doctor must be active
        if doctor and not doctor.is_active:
            raise serializers.ValidationError({
                'doctor': 'This doctor is currently inactive.'
            })

        # Doctor must belong to selected hospital
        if doctor and hospital and doctor.hospital_id != hospital.id:
            raise serializers.ValidationError({
                'hospital': 'This doctor does not belong to the selected hospital.'
            })

        # Hospital Admin can manage only their hospital
        if role == 'HOSPITAL_ADMIN':
            admin_hospital_id = request.user.profile.hospital_id

            if hospital and hospital.id != admin_hospital_id:
                raise serializers.ValidationError({
                    'hospital': 'You can manage appointments only in your hospital.'
                })

        # Patient update restrictions
        if role == 'PATIENT':

            if instance:

                if instance.status not in ['PENDING', 'CONFIRMED']:
                    raise serializers.ValidationError({
                        'status': 'This appointment cannot be cancelled.'
                    })

                allowed_fields = ['status']

                for field in attrs:
                    if field not in allowed_fields:
                        raise serializers.ValidationError({
                            field: 'Patients can only update the appointment status.'
                        })

                if 'status' in attrs and attrs['status'] != 'CANCELLED':
                    raise serializers.ValidationError({
                        'status': 'Patients can only cancel appointments.'
                    })

            else:
                if 'status' in attrs and attrs['status'] != 'PENDING':
                    raise serializers.ValidationError({
                        'status': 'Patients can only create pending appointments.'
                    })

        # Run booking validations only when creating
        # or changing appointment details
        booking_changed = (
            not instance
            or any(
                field in attrs
                for field in [
                    'doctor',
                    'hospital',
                    'appointment_date',
                    'appointment_time'
                ]
            )
        )

        if booking_changed:

            # Prevent appointments in the past
            if appointment_date and appointment_date < timezone.localdate():
                raise serializers.ValidationError({
                    'appointment_date': 'Appointments cannot be booked in the past.'
                })

            if (
                appointment_date == timezone.localdate()
                and appointment_time
            ):
                current_time = timezone.localtime().time()

                if appointment_time <= current_time:
                    raise serializers.ValidationError({
                        'appointment_time': 'You cannot book an appointment for a past time.'
                    })

            if doctor and appointment_date and appointment_time:

                weekday = appointment_date.strftime('%a').upper()

                availability = DoctorAvailability.objects.filter(
                    doctor=doctor,
                    weekday=weekday,
                    is_available=True,
                    start_time__lte=appointment_time,
                    end_time__gt=appointment_time
                ).first()

                if availability:

                    appointment_start = datetime.combine(
                        appointment_date,
                        appointment_time
                    )

                    appointment_end = appointment_start + timedelta(
                        minutes=availability.slot_duration
                    )

                    schedule_end = datetime.combine(
                        appointment_date,
                        availability.end_time
                    )

                    if appointment_end > schedule_end:
                        raise serializers.ValidationError({
                            'appointment_time':
                            'The appointment does not fit within the doctor’s working hours.'
                        })

                    elapsed = (
                        appointment_start -
                        datetime.combine(
                            appointment_date,
                            availability.start_time
                        )
                    )

                    if elapsed.total_seconds() % (
                        availability.slot_duration * 60
                    ) != 0:
                        raise serializers.ValidationError({
                            'appointment_time':
                            'Please select a valid appointment slot.'
                        })

                available = DoctorAvailability.objects.filter(
                    doctor=doctor,
                    weekday=weekday,
                    is_available=True,
                    start_time__lte=appointment_time,
                    end_time__gt=appointment_time
                ).exists()

                if not available:
                    raise serializers.ValidationError({
                        'appointment_time':
                        'The doctor is not available at this time.'
                    })

                # Prevent duplicate bookings
                existing = Appointment.objects.filter(
                    doctor=doctor,
                    appointment_date=appointment_date,
                    appointment_time=appointment_time,
                    status__in=['PENDING', 'CONFIRMED']
                )

                if instance:
                    existing = existing.exclude(pk=instance.pk)

                if existing.exists():
                    raise serializers.ValidationError({
                        'appointment_time':
                        'This time slot is already booked for this doctor.'
                    })

        return attrs
