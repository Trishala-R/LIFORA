
from rest_framework import serializers

from .models import Ambulance, AmbulanceRequest, EmergencyIncident


class AmbulanceSerializer(serializers.ModelSerializer):

    class Meta:
        model = Ambulance
        fields = '__all__'
        extra_kwargs = {
            'hospital': {'required': False}
        }

    def validate(self, attrs):
        request = self.context.get('request')

        hospital = attrs.get('hospital')
        emergency = attrs.get('assigned_emergency')

        if self.instance:
            if hospital is None:
                hospital = self.instance.hospital

            if 'assigned_emergency' not in attrs:
                emergency = self.instance.assigned_emergency

        if request and request.user.is_authenticated:
            if request.user.profile.role == 'HOSPITAL_ADMIN':
                hospital = request.user.profile.hospital

        if emergency and hospital:
            if emergency.hospital_id != hospital.id:
                raise serializers.ValidationError({
                    'assigned_emergency':
                    'Emergency case must belong to the same hospital.'
                })

        return attrs


class AmbulanceRequestSerializer(serializers.ModelSerializer):

    class Meta:
        model = AmbulanceRequest
        fields = [
            'id',
            'patient',
            'requester_name',
            'requester_phone',
            'emergency_type',
            'location',
            'description',
            'hospital',
            'incident',
            'ambulance',
            'status',
            'created_at',
        ]

        read_only_fields = [
            'id',
            'patient',
            'incident',
            'ambulance',
            'status',
            'created_at',
        ]

    def validate_requester_phone(self, value):
        phone = value.strip().replace(' ', '').replace('-', '')

        if not phone.isdigit() or not 10 <= len(phone) <= 15:
            raise serializers.ValidationError(
                'Enter a valid contact number.'
            )

        return phone


class AmbulanceRequestManagementSerializer(serializers.ModelSerializer):

    class Meta:
        model = AmbulanceRequest
        fields = '__all__'

        read_only_fields = [
            'id',
            'patient',
            'requester_name',
            'requester_phone',
            'emergency_type',
            'location',
            'description',
            'hospital',
            'created_at',
        ]

    def validate(self, attrs):
        hospital = self.instance.hospital if self.instance else None

        incident = attrs.get(
            'incident',
            self.instance.incident if self.instance else None
        )

        ambulance = attrs.get(
            'ambulance',
            self.instance.ambulance if self.instance else None
        )

        if incident and incident.hospital_id != hospital.id:
            raise serializers.ValidationError({
                'incident': 'Incident must belong to the same hospital.'
            })

        if ambulance and ambulance.hospital_id != hospital.id:
            raise serializers.ValidationError({
                'ambulance': 'Ambulance must belong to the same hospital.'
            })

        return attrs


class EmergencyIncidentSerializer(serializers.ModelSerializer):

    class Meta:
        model = EmergencyIncident
        fields = '__all__'

        read_only_fields = [
            'id',
            'created_at',
        ]

    def validate(self, attrs):
        hospital = attrs.get(
            'hospital',
            self.instance.hospital if self.instance else None
        )

        if not hospital:
            raise serializers.ValidationError({
                'hospital': 'Please select a hospital.'
            })

        required = attrs.get(
            'ambulances_required',
            self.instance.ambulances_required if self.instance else 1
        )

        assigned = attrs.get(
            'ambulances_assigned',
            self.instance.ambulances_assigned if self.instance else 0
        )

        dispatched = attrs.get(
            'ambulances_dispatched',
            self.instance.ambulances_dispatched if self.instance else 0
        )

        if assigned > required:
            raise serializers.ValidationError({
                'ambulances_assigned':
                'Assigned ambulances cannot exceed the required number.'
            })

        if dispatched > assigned:
            raise serializers.ValidationError({
                'ambulances_dispatched':
                'Dispatched ambulances cannot exceed the assigned number.'
            })

        return attrs
