from django.db import models
from hospitals.models import Hospital
from patients.models import Patient


class Bed(models.Model):

    BED_TYPES = [
        ('GENERAL', 'General Ward'),
        ('PRIVATE', 'Private Room'),
        ('ICU', 'ICU'),
        ('EMERGENCY', 'Emergency'),
    ]

    BED_STATUS = [
        ('AVAILABLE', 'Available'),
        ('OCCUPIED', 'Occupied'),
        ('MAINTENANCE', 'Under Maintenance'),
    ]

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='beds'
    )

    bed_number = models.CharField(max_length=20)

    bed_type = models.CharField(
        max_length=15,
        choices=BED_TYPES
    )

    status = models.CharField(
        max_length=15,
        choices=BED_STATUS,
        default='AVAILABLE'
    )

    patient = models.ForeignKey(
        Patient,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='bed_assignments'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('hospital', 'bed_number')

    def __str__(self):
        return f"{self.hospital.name} - Bed {self.bed_number}"