
from django.utils import timezone
from rest_framework import serializers
from .models import (
    Prescription,
    PrescriptionMedicine,
    MedicationIntake,
    MedicationCourseReport,
)

class PrescriptionMedicineSerializer(serializers.ModelSerializer):

    class Meta:
        model = PrescriptionMedicine
        fields = '__all__'
        read_only_fields = ['id']

    def validate_medicine_name(self, value):
        if not value.strip():
            raise serializers.ValidationError('Medicine name cannot be empty.')
        return value.strip()

    def validate_dosage(self, value):
        if not value.strip():
            raise serializers.ValidationError('Dosage is required.')
        return value.strip()

    def validate_frequency(self, value):
        if not value.strip():
            raise serializers.ValidationError('Frequency is required.')
        return value.strip()

    def validate_duration(self, value):
        if not value.strip():
            raise serializers.ValidationError('Duration is required.')
        return value.strip()

    def validate_prescription(self, prescription):
        user = self.context['request'].user
        role = user.profile.role

        if self.instance and prescription.id != self.instance.prescription_id:
            raise serializers.ValidationError(
                'A medicine cannot be moved to another prescription.'
            )

        if role == 'DOCTOR':
            if prescription.doctor.user_id != user.id:
                raise serializers.ValidationError(
                    'You can only manage medicines in your own prescriptions.'
                )

            if prescription.status != 'ACTIVE':
                raise serializers.ValidationError(
                    'Medicines can only be changed in active prescriptions.'
                )

        if role == 'HOSPITAL_ADMIN':
            if prescription.medical_record.hospital_id != user.profile.hospital_id:
                raise serializers.ValidationError(
                    'You cannot access another hospital prescription.'
                )

        if role == 'PATIENT':
            if prescription.patient.user_id != user.id:
                raise serializers.ValidationError(
                    'You can only access your own prescriptions.'
                )

        return prescription


class PrescriptionSerializer(serializers.ModelSerializer):

    medicines = PrescriptionMedicineSerializer(many=True, read_only=True)

    class Meta:
        model = Prescription
        fields = '__all__'
        read_only_fields = [
            'id',
            'patient',
            'doctor',
            'prescription_date',
            'created_at',
        ]

    def validate_medical_record(self, medical_record):
        user = self.context['request'].user

        if medical_record.doctor.user_id != user.id:
            raise serializers.ValidationError(
                'You can only prescribe for your own medical records.'
            )

        if not medical_record.doctor.is_active:
            raise serializers.ValidationError(
                'Inactive doctors cannot create prescriptions.'
            )

        if self.instance:
            if medical_record.id != self.instance.medical_record_id:
                raise serializers.ValidationError(
                    'The medical record cannot be changed after prescription creation.'
                )
        elif Prescription.objects.filter(
            medical_record=medical_record
        ).exists():
            raise serializers.ValidationError(
                'A prescription already exists for this medical record.'
            )

        return medical_record

    def validate_expiry_date(self, value):
        if value and value < timezone.localdate():
            raise serializers.ValidationError(
                'Expiry date cannot be in the past.'
            )
        return value

    def validate_status(self, value):
        if self.instance and self.instance.status != 'ACTIVE':
            raise serializers.ValidationError(
                'Completed or cancelled prescriptions cannot be changed.'
            )
        return value

    def create(self, validated_data):
        medical_record = validated_data['medical_record']

        return Prescription.objects.create(
            patient=medical_record.patient,
            doctor=medical_record.doctor,
            **validated_data
        )

class MedicationIntakeSerializer(serializers.ModelSerializer):

    class Meta:
        model = MedicationIntake
        fields = '__all__'
        read_only_fields = [
            'id',
            'patient',
            'created_at',
        ]

    def validate_prescription_medicine(self, medicine):
        user = self.context['request'].user

        if medicine.prescription.patient.user_id != user.id:
            raise serializers.ValidationError(
                'You can only track medicines prescribed to you.'
            )

        if medicine.prescription.status != 'ACTIVE':
            raise serializers.ValidationError(
                'You can only track medicines in active prescriptions.'
            )

        return medicine

    def validate_scheduled_at(self, value):
        if value > timezone.now():
            raise serializers.ValidationError(
                'Scheduled time cannot be in the future.'
            )
        return value

    def validate(self, attrs):
        medicine = attrs.get(
            'prescription_medicine',
            self.instance.prescription_medicine if self.instance else None
        )

        if self.instance and medicine.id != self.instance.prescription_medicine_id:
            raise serializers.ValidationError(
                'An intake record cannot be moved to another medicine.'
            )

        if medicine and medicine.prescription.patient.user_id != self.context['request'].user.id:
            raise serializers.ValidationError(
                'You can only track your own medication.'
            )

        return attrs

class MedicationCourseReportSerializer(serializers.ModelSerializer):

    class Meta:
        model = MedicationCourseReport
        fields = '__all__'
        read_only_fields = [
            'id',
            'patient',
            'reported_at',
            'reviewed_at',
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get('request')

        if request and request.user.profile.role == 'PATIENT':
            self.fields['status'].read_only = True
            self.fields['doctor_notes'].read_only = True

    def validate_prescription_medicine(self, medicine):
        user = self.context['request'].user

        if medicine.prescription.patient.user_id != user.id:
            raise serializers.ValidationError(
                'You can only report completion for your own medicines.'
            )

        if medicine.prescription.status != 'ACTIVE':
            raise serializers.ValidationError(
                'You can only report completion for active prescriptions.'
            )

        return medicine

    def validate(self, attrs):
        medicine = attrs.get(
            'prescription_medicine',
            self.instance.prescription_medicine if self.instance else None
        )

        if self.instance and medicine.id != self.instance.prescription_medicine_id:
            raise serializers.ValidationError(
                'A completion report cannot be moved to another medicine.'
            )

        return attrs
