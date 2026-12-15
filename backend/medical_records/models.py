
from django.db import models
from patients.models import Patient
from doctors.models import Doctor
from hospitals.models import Hospital


class MedicalRecord(models.Model):

    patient = models.ForeignKey(
        Patient,
        on_delete=models.CASCADE,
        related_name='medical_records'
    )

    doctor = models.ForeignKey(
        Doctor,
        on_delete=models.PROTECT,
        related_name='medical_records'
    )

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='medical_records'
    )

    visit_date = models.DateField()

    symptoms = models.TextField(blank=True)
    diagnosis = models.TextField()
    treatment_notes = models.TextField(blank=True)

    follow_up_date = models.DateField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.patient} - {self.visit_date}"
