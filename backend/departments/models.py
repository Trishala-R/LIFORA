
from django.db import models
from hospitals.models import Hospital


class Department(models.Model):

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='departments'
    )

    name = models.CharField(max_length=150)
    department_code = models.CharField(max_length=20)

    description = models.TextField(blank=True)

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('hospital', 'department_code')

    def __str__(self):
        return f"{self.name} - {self.hospital.name}"
