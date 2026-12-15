from rest_framework import serializers
from .models import Bed


class BedSerializer(serializers.ModelSerializer):

    class Meta:
        model = Bed
        fields = '__all__'
        extra_kwargs = {
            'hospital': {'required': False}
        }
        validators = []

    def validate(self, attrs):
        request = self.context.get('request')

        hospital = attrs.get('hospital')
        bed_number = attrs.get('bed_number')

        if self.instance:
            hospital = hospital or self.instance.hospital
            bed_number = bed_number or self.instance.bed_number

        elif request and request.user.profile.role == 'HOSPITAL_ADMIN':
            hospital = request.user.profile.hospital

        if not hospital:
            raise serializers.ValidationError({
                'hospital': 'Hospital is required.'
            })

        duplicate = Bed.objects.filter(
            hospital=hospital,
            bed_number=bed_number
        )

        if self.instance:
            duplicate = duplicate.exclude(pk=self.instance.pk)

        if duplicate.exists():
            raise serializers.ValidationError({
                'bed_number': 'This bed number already exists in this hospital.'
            })

        patient = attrs.get('patient')
        status = attrs.get('status', 'AVAILABLE')

        if self.instance:
            if 'patient' not in attrs:
                patient = self.instance.patient

            if 'status' not in attrs:
                status = self.instance.status

        if patient and status != 'OCCUPIED':
            raise serializers.ValidationError({
                'status': 'A bed with an assigned patient must be OCCUPIED.'
            })

        if status == 'OCCUPIED' and not patient:
            raise serializers.ValidationError({
                'patient': 'Assign a patient before marking the bed OCCUPIED.'
            })

        if status == 'AVAILABLE' and patient:
            raise serializers.ValidationError({
                'patient': 'Remove the patient before marking the bed AVAILABLE.'
            })

        if status == 'MAINTENANCE' and patient:
            raise serializers.ValidationError({
                'patient': 'Remove the patient before marking the bed under maintenance.'
            })

        return attrs