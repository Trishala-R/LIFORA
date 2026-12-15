
from django.utils import timezone
from rest_framework import serializers

from .models import MedicalRecord


class MedicalRecordSerializer(serializers.ModelSerializer):

    class Meta:
        model = MedicalRecord
        fields = '__all__'
        read_only_fields = [
            'id',
            'created_at',
            'doctor',
            'hospital',
        ]

    def validate(self, attrs):
        instance = self.instance

        patient = attrs.get(
            'patient',
            instance.patient if instance else None
        )

        visit_date = attrs.get(
            'visit_date',
            instance.visit_date if instance else None
        )

        follow_up_date = attrs.get(
            'follow_up_date',
            instance.follow_up_date if instance else None
        )

        if not patient:
            raise serializers.ValidationError({
                'patient': 'Please select a patient.'
            })

        if instance and patient != instance.patient:
            raise serializers.ValidationError({
                'patient': 'Patient cannot be changed after record creation.'
            })

        if visit_date and visit_date > timezone.localdate():
            raise serializers.ValidationError({
                'visit_date': 'Visit date cannot be in the future.'
            })

        if follow_up_date and visit_date:
            if follow_up_date < visit_date:
                raise serializers.ValidationError({
                    'follow_up_date': 'Follow-up date cannot be earlier than visit date.'
                })

        if instance:
            if not instance.doctor.is_active:
                raise serializers.ValidationError({
                    'doctor': 'Inactive doctors cannot update medical records.'
                })

        return attrs
