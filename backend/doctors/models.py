from django.contrib.auth.models import User
from django.db import models
from hospitals.models import Hospital
from departments.models import Department


class Doctor(models.Model):
    user = models.OneToOneField(
    User,
    on_delete=models.SET_NULL,
    null=True,
    blank=True,
    related_name='doctor_profile'
)

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='doctors'
    )

    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name='doctors'
    )

    full_name = models.CharField(max_length=150)
    qualification = models.CharField(max_length=200)
    specialization = models.CharField(max_length=150)

    experience_years = models.PositiveIntegerField(default=0)

    phone = models.CharField(max_length=15)
    email = models.EmailField(unique=True)

    consultation_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    is_available = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Dr. {self.full_name} - {self.hospital.name}"
