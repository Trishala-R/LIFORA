
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.core.exceptions import ValidationError
from doctors.models import Doctor


class DoctorAvailability(models.Model):

    WEEKDAYS = [
        ('MON', 'Monday'),
        ('TUE', 'Tuesday'),
        ('WED', 'Wednesday'),
        ('THU', 'Thursday'),
        ('FRI', 'Friday'),
        ('SAT', 'Saturday'),
        ('SUN', 'Sunday'),
    ]

    doctor = models.ForeignKey(
        Doctor,
        on_delete=models.CASCADE,
        related_name='availability'
    )

    weekday = models.CharField(
        max_length=3,
        choices=WEEKDAYS
    )

    start_time = models.TimeField()
    end_time = models.TimeField()

    slot_duration = models.PositiveIntegerField(
    default=30,
    validators=[
        MinValueValidator(10),
        MaxValueValidator(120)
    ]
)

    is_available = models.BooleanField(default=True)

    
    def clean(self):
        super().clean()

        if self.start_time and self.end_time:
            if self.end_time <= self.start_time:
                raise ValidationError({
                    'end_time': 'End time must be later than start time.'
                })

        if not 10 <= self.slot_duration <= 120:
            raise ValidationError({
                'slot_duration': 'Consultation duration must be between 10 and 120 minutes.'
            })

        if (
            self.doctor_id
            and self.weekday
            and self.start_time
            and self.end_time
            and self.is_available
        ):
            overlapping = DoctorAvailability.objects.filter(
                doctor_id=self.doctor_id,
                weekday=self.weekday,
                is_available=True,
                start_time__lt=self.end_time,
                end_time__gt=self.start_time
            ).exclude(pk=self.pk)

            if overlapping.exists():
                raise ValidationError({
                    'start_time': 'This doctor already has an overlapping schedule on this weekday.'
                })


    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    slot_duration__gte=10,
                    slot_duration__lte=120
                ),
                name='valid_consultation_duration'
            ),
            models.CheckConstraint(
                condition=models.Q(
                    end_time__gt=models.F('start_time')
                ),
                name='valid_availability_time_range'
            )
        ]

    def __str__(self):
        return f"{self.doctor.full_name} - {self.get_weekday_display()}"