
from django.db import models
from django.contrib.auth.models import User
from hospitals.models import Hospital


class UserProfile(models.Model):

    ROLE_CHOICES = [
        ('SUPER_ADMIN', 'Super Admin'),
        ('HOSPITAL_ADMIN', 'Hospital Admin'),
        ('DOCTOR', 'Doctor'),
        ('PATIENT', 'Patient'),
        ('BLOOD_DONOR', 'Blood Donor'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile'
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default='PATIENT'
    )

    hospital = models.ForeignKey(
    Hospital,
    on_delete=models.SET_NULL,
    null=True,
    blank=True,
    related_name='staff_profiles'
)

    phone = models.CharField(max_length=15, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.role}"
