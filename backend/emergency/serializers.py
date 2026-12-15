from rest_framework import serializers
from .models import EmergencyCase


class EmergencyCaseSerializer(serializers.ModelSerializer):

    class Meta:
        model = EmergencyCase
        fields = '__all__'
        extra_kwargs = {
            'hospital': {'required': False}
        }
        read_only_fields = ['reported_at']

    def validate(self, attrs):
        request = self.context.get('request')

        hospital = attrs.get('hospital')
        doctor = attrs.get('assigned_doctor')

        if self.instance and hospital is None:
            hospital = self.instance.hospital

        if doctor:
            if doctor.hospital_id != hospital.id:
                raise serializers.ValidationError({
                    'assigned_doctor': 'Doctor must belong to the same hospital.'
                })

        if request and request.user.profile.role == 'HOSPITAL_ADMIN':
            admin_hospital = request.user.profile.hospital

            if hospital and hospital.id != admin_hospital.id:
                raise serializers.ValidationError({
                    'hospital': 'You can only manage emergency cases in your hospital.'
                })

        return attrs

    def update(self, instance, validated_data):
        if instance.status == 'CLOSED':
            raise serializers.ValidationError({
                'status': 'Closed emergency cases cannot be modified.'
            })

        return super().update(instance, validated_data)