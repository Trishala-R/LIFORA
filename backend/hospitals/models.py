
from django.db import models


class Hospital(models.Model):

    name = models.CharField(max_length=200)
    hospital_code = models.CharField(max_length=20, unique=True)

    address = models.TextField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    pincode = models.CharField(max_length=10)

    phone = models.CharField(max_length=15)
    email = models.EmailField()

    registration_number = models.CharField(
        max_length=100,
        unique=True
    )

    established_date = models.DateField(null=True, blank=True)

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
