from django.db import models


class ReportLog(models.Model):

    REPORT_TYPES = [
        ('APPOINTMENT', 'Appointment Report'),
        ('PATIENT', 'Patient Report'),
        ('DOCTOR', 'Doctor Report'),
        ('EMERGENCY', 'Emergency Report'),
        ('BLOOD', 'Blood Inventory Report'),
        ('HOSPITAL', 'Hospital Report'),
    ]

    report_type = models.CharField(
        max_length=20,
        choices=REPORT_TYPES
    )

    generated_by = models.CharField(max_length=150)

    generated_at = models.DateTimeField(auto_now_add=True)

    description = models.TextField(blank=True)

    def __str__(self):
        return f"{self.get_report_type_display()} - {self.generated_at}"