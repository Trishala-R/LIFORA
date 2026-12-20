
from rest_framework import serializers
from .models import DoctorAvailability
from doctors.models import Doctor


class DoctorAvailabilitySerializer(serializers.ModelSerializer):

    class Meta:
        model = DoctorAvailability
        fields = '__all__'
        read_only_fields = ['id']

    def validate_doctor(self, doctor):

        if not doctor.is_active:
            raise serializers.ValidationError(
                "Availability cannot be assigned to an inactive doctor."
            )

        request = self.context.get('request')

        if request and request.user.is_authenticated:
            role = request.user.profile.role

            if role == 'HOSPITAL_ADMIN':
                if doctor.hospital_id != request.user.profile.hospital_id:
                    raise serializers.ValidationError(
                        "You can manage availability only for doctors in your hospital."
                    )

            elif role == 'DOCTOR':
                if doctor.user_id != request.user.id:
                    raise serializers.ValidationError(
                        "You can manage only your own availability."
                    )

            elif role != 'SUPER_ADMIN':
                raise serializers.ValidationError(
                    "You do not have permission to manage availability."
                )

        return doctor

    def validate(self, attrs):

        instance = self.instance

        doctor = attrs.get(
            'doctor',
            instance.doctor if instance else None
        )

        weekday = attrs.get(
            'weekday',
            instance.weekday if instance else None
        )

        start_time = attrs.get(
            'start_time',
            instance.start_time if instance else None
        )

        end_time = attrs.get(
            'end_time',
            instance.end_time if instance else None
        )

        slot_duration = attrs.get(
            'slot_duration',
            instance.slot_duration if instance else 30
        )

        is_available = attrs.get(
            'is_available',
            instance.is_available if instance else True
        )

        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError({
                'end_time': 'End time must be later than start time.'
            })

        if not 10 <= slot_duration <= 120:
            raise serializers.ValidationError({
                'slot_duration': 'Consultation duration must be between 10 and 120 minutes.'
            })

        if doctor and weekday and start_time and end_time and is_available:

            overlapping = DoctorAvailability.objects.filter(
                doctor=doctor,
                weekday=weekday,
                is_available=True,
                start_time__lt=end_time,
                end_time__gt=start_time
            ).exclude(
                pk=instance.pk if instance else None
            )

            if overlapping.exists():
                raise serializers.ValidationError({
                    'start_time': 'This doctor already has an overlapping schedule on this weekday.'
                })

        return attrs

    def create(self, validated_data):
        availability = DoctorAvailability(**validated_data)
        availability.full_clean()
        availability.save()
        return availability

    def update(self, instance, validated_data):

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.full_clean()
        instance.save()
        return instance
