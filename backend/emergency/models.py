
from django.db import models
from patients.models import Patient
from hospitals.models import Hospital
from doctors.models import Doctor


class EmergencyCase(models.Model):

    CASE_TYPES = [
        ('ACCIDENT', 'Accident'),
        ('HEAD_INJURY', 'Head Injury'),
        ('SPINE_INJURY', 'Spine Injury'),
        ('CARDIAC', 'Cardiac Emergency'),
        ('BREATHING', 'Breathing Emergency'),
        ('OTHER', 'Other'),
    ]

    SEVERITY_LEVELS = [
        ('CRITICAL', 'Critical'),
        ('HIGH', 'High'),
        ('MEDIUM', 'Medium'),
        ('LOW', 'Low'),
    ]

    STATUS_CHOICES = [
        ('REPORTED', 'Reported'),
        ('ASSIGNED', 'Doctor Assigned'),
        ('TREATMENT', 'Under Treatment'),
        ('STABILIZED', 'Stabilized'),
        ('TRANSFERRED', 'Transferred'),
        ('CLOSED', 'Closed'),
    ]

    patient = models.ForeignKey(
        Patient,
        on_delete=models.PROTECT,
        related_name='emergency_cases',
        null=True,
        blank=True
    )

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='emergency_cases'
    )

    assigned_doctor = models.ForeignKey(
        Doctor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='emergency_cases'
    )

    case_type = models.CharField(
        max_length=20,
        choices=CASE_TYPES
    )

    severity = models.CharField(
        max_length=10,
        choices=SEVERITY_LEVELS
    )

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default='REPORTED'
    )

    description = models.TextField()
    reported_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.case_type} - {self.hospital.name}"
