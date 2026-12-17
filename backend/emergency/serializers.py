
from rest_framework import serializers
from .models import EmergencyCase


class EmergencyCaseSerializer(serializers.ModelSerializer):

    class Meta:
        model = EmergencyCase
        fields = '__all__'
        read_only_fields = ['patient', 'reported_at']

    def validate(self, attrs):
        request = self.context.get('request')

        hospital = attrs.get(
            'hospital',
            self.instance.hospital if self.instance else None
        )

        doctor = attrs.get(
            'assigned_doctor',
            self.instance.assigned_doctor if self.instance else None
        )

        if request and request.user.is_authenticated:
            if request.user.profile.role == 'HOSPITAL_ADMIN':
                hospital = request.user.profile.hospital
                attrs['hospital'] = hospital

        if not hospital:
            raise serializers.ValidationError({
                'hospital': 'Please select a hospital.'
            })

        if doctor and doctor.hospital_id != hospital.id:
            raise serializers.ValidationError({
                'assigned_doctor':
                    'Doctor must belong to the selected hospital.'
            })

        if request and request.user.is_authenticated:
            role = request.user.profile.role

            if role == 'PATIENT':
                if not hasattr(request.user, 'patient_profile'):
                    raise serializers.ValidationError(
                        'Your account does not have a patient profile.'
                    )

            elif role == 'HOSPITAL_ADMIN':
                admin_hospital = request.user.profile.hospital

                if not admin_hospital:
                    raise serializers.ValidationError(
                        'No hospital is assigned to this admin.'
                    )

                if hospital.id != admin_hospital.id:
                    raise serializers.ValidationError({
                        'hospital':
                            'You can only manage cases in your hospital.'
                    })

        return attrs

    def create(self, validated_data):
        request = self.context.get('request')

        if request and request.user.profile.role == 'PATIENT':
            validated_data['patient'] = request.user.patient_profile

        return super().create(validated_data)

    def update(self, instance, validated_data):
        if instance.status == 'CLOSED':
            raise serializers.ValidationError({
                'status': 'Closed emergency cases cannot be modified.'
            })

        return super().update(instance, validated_data)
