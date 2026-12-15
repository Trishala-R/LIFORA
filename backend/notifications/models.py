from django.db import models
from django.contrib.auth.models import User


class Notification(models.Model):

    NOTIFICATION_TYPES = [
    ('APPOINTMENT', 'Appointment'),
    ('EMERGENCY', 'Emergency'),
    ('BLOOD_REQUEST', 'Blood Request'),
    ('DONOR_RESPONSE', 'Donor Response'),
    ('AMBULANCE', 'Ambulance'),
    ('PRESCRIPTION', 'Prescription'),
    ('GENERAL', 'General'),
]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='notifications'
    )

    notification_type = models.CharField(
        max_length=20,
        choices=NOTIFICATION_TYPES
    )

    title = models.CharField(max_length=200)
    message = models.TextField()

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.title}"