
from django.db import models
from patients.models import Patient
from doctors.models import Doctor
from medical_records.models import MedicalRecord


class Prescription(models.Model):

    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    patient = models.ForeignKey(
        Patient,
        on_delete=models.CASCADE,
        related_name='prescriptions'
    )

    doctor = models.ForeignKey(
        Doctor,
        on_delete=models.PROTECT,
        related_name='prescriptions'
    )

    medical_record = models.ForeignKey(
        MedicalRecord,
        on_delete=models.PROTECT,
        related_name='prescriptions'
    )

    prescription_date = models.DateField(auto_now_add=True)

    expiry_date = models.DateField(
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='ACTIVE'
    )

    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['medical_record'],
                name='unique_prescription_per_medical_record'
            )
        ]

    def __str__(self):
        return f"Prescription - {self.patient}"


class PrescriptionMedicine(models.Model):

    prescription = models.ForeignKey(
        Prescription,
        on_delete=models.CASCADE,
        related_name='medicines'
    )

    medicine_name = models.CharField(max_length=150)
    dosage = models.CharField(max_length=100)
    frequency = models.CharField(max_length=100)
    duration = models.CharField(max_length=100)

    instructions = models.TextField(blank=True)

    def __str__(self):
        return self.medicine_name

class MedicationIntake(models.Model):

    INTAKE_STATUS_CHOICES = [
        ('TAKEN', 'Taken'),
        ('MISSED', 'Missed'),
        ('SKIPPED', 'Skipped'),
    ]

    prescription_medicine = models.ForeignKey(
        PrescriptionMedicine,
        on_delete=models.CASCADE,
        related_name='intake_records'
    )

    patient = models.ForeignKey(
        Patient,
        on_delete=models.CASCADE,
        related_name='medication_intakes'
    )

    scheduled_at = models.DateTimeField()

    status = models.CharField(
        max_length=20,
        choices=INTAKE_STATUS_CHOICES,
        default='TAKEN'
    )

    taken_at = models.DateTimeField(
        null=True,
        blank=True
    )

    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-scheduled_at']

    def __str__(self):
        return f"{self.patient} - {self.prescription_medicine.medicine_name} - {self.status}"

class MedicationCourseReport(models.Model):

    STATUS_CHOICES = [
        ('PENDING', 'Pending Doctor Review'),
        ('CONFIRMED', 'Confirmed'),
        ('REJECTED', 'Rejected'),
    ]

    prescription_medicine = models.ForeignKey(
        PrescriptionMedicine,
        on_delete=models.CASCADE,
        related_name='completion_reports'
    )

    patient = models.ForeignKey(
        Patient,
        on_delete=models.CASCADE,
        related_name='medication_course_reports'
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    patient_notes = models.TextField(blank=True)

    doctor_notes = models.TextField(blank=True)

    reported_at = models.DateTimeField(auto_now_add=True)

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    def __str__(self):
        return (
            f"{self.patient} - "
            f"{self.prescription_medicine.medicine_name} - "
            f"{self.status}"
        )