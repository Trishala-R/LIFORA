
from django.db import models
from django.contrib.auth.models import User


class Notification(models.Model):

    NOTIFICATION_TYPES = [
        ('APPOINTMENT', 'Appointment'),
        ('EMERGENCY', 'Emergency Alert'),
        ('BLOOD_REQUEST', 'Blood Request'),
        ('DONOR_RESPONSE', 'Donor Response'),
        ('AMBULANCE', 'Ambulance'),
        ('PRESCRIPTION', 'Prescription'),
        ('HOSPITAL_REGISTRATION', 'New Hospital Registration'),
        ('APPROVAL_REQUEST', 'Hospital Approval Request'),
        ('HOSPITAL_APPROVED', 'Hospital Approved'),
        ('HOSPITAL_REJECTED', 'Hospital Rejected'),
        ('ADMIN_ASSIGNED', 'Hospital Admin Assigned'),
        ('HOSPITAL_ACTIVATED', 'Hospital Activated'),
        ('HOSPITAL_DEACTIVATED', 'Hospital Deactivated'),
        ('CRITICAL_BLOOD_STOCK', 'Critical Blood Stock'),
        ('PLATFORM_UPDATE', 'Platform Update'),
        ('SYSTEM_ALERT', 'System Alert'),
        ('GENERAL', 'General'),
    ]

    PRIORITY_CHOICES = [
        ('NORMAL', 'Normal'),
        ('HIGH', 'High'),
        ('CRITICAL', 'Critical'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='notifications'
    )

    hospital = models.ForeignKey(
        'hospitals.Hospital',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='notifications'
    )

    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_notifications'
    )

    notification_type = models.CharField(
        max_length=30,
        choices=NOTIFICATION_TYPES
    )

    priority = models.CharField(
        max_length=10,
        choices=PRIORITY_CHOICES,
        default='NORMAL'
    )

    title = models.CharField(max_length=200)
    message = models.TextField()

    is_read = models.BooleanField(default=False)
    is_announcement = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.title}"
