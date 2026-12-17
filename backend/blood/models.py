
from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator


class BloodDonor(models.Model):

    BLOOD_GROUPS = [
        ('A+', 'A Positive'),
        ('A-', 'A Negative'),
        ('B+', 'B Positive'),
        ('B-', 'B Negative'),
        ('AB+', 'AB Positive'),
        ('AB-', 'AB Negative'),
        ('O+', 'O Positive'),
        ('O-', 'O Negative'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='blood_donor_profile'
    )

    blood_group = models.CharField(
        max_length=3,
        choices=BLOOD_GROUPS
    )

    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)

    is_available = models.BooleanField(default=True)

    last_donation_date = models.DateField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.blood_group}"


class BloodInventory(models.Model):

    hospital = models.ForeignKey(
        'hospitals.Hospital',
        on_delete=models.CASCADE,
        related_name='blood_inventory'
    )

    blood_group = models.CharField(
        max_length=3,
        choices=BloodDonor.BLOOD_GROUPS
    )

    units_available = models.PositiveIntegerField(default=0)
    units_reserved = models.PositiveIntegerField(default=0)

    expiry_date = models.DateField(null=True, blank=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.hospital.name} - {self.blood_group}"


class BloodRequest(models.Model):

    PRIORITY_CHOICES = [
        ('CRITICAL', 'Critical'),
        ('HIGH', 'High'),
        ('NORMAL', 'Normal'),
    ]

    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('FULFILLED', 'Fulfilled'),
        ('CANCELLED', 'Cancelled'),
    ]

    hospital = models.ForeignKey(
        'hospitals.Hospital',
        on_delete=models.PROTECT,
        related_name='blood_requests'
    )

    emergency_case = models.ForeignKey(
        'emergency.EmergencyCase',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='blood_requests'
    )

    blood_group = models.CharField(
        max_length=3,
        choices=BloodDonor.BLOOD_GROUPS
    )

    units_required = models.PositiveIntegerField()

    priority = models.CharField(
        max_length=10,
        choices=PRIORITY_CHOICES,
        default='NORMAL'
    )

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    notes = models.TextField(blank=True)

    requested_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.blood_group} - {self.hospital.name} - {self.status}"


class DonorResponse(models.Model):

    RESPONSE_CHOICES = [
        ('PENDING', 'Pending'),
        ('ACCEPTED', 'Accepted'),
        ('DECLINED', 'Declined'),
    ]

    blood_request = models.ForeignKey(
        BloodRequest,
        on_delete=models.CASCADE,
        related_name='donor_responses'
    )

    donor = models.ForeignKey(
        BloodDonor,
        on_delete=models.CASCADE,
        related_name='responses'
    )

    response = models.CharField(
        max_length=10,
        choices=RESPONSE_CHOICES,
        default='PENDING'
    )

    responded_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('blood_request', 'donor')

    def __str__(self):
        return f"{self.donor} - {self.blood_request} - {self.response}"


class BloodReservation(models.Model):

    blood_request = models.ForeignKey(
        BloodRequest,
        on_delete=models.CASCADE,
        related_name='reservations'
    )

    inventory = models.ForeignKey(
        BloodInventory,
        on_delete=models.PROTECT,
        related_name='reservations'
    )

    units_reserved = models.PositiveIntegerField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['blood_request', 'inventory'],
                name='unique_blood_request_inventory'
            )
        ]

    def __str__(self):
        return (
            f"{self.blood_request.blood_group} - "
            f"{self.units_reserved} units"
        )


class Donation(models.Model):

    donor = models.ForeignKey(
        BloodDonor,
        on_delete=models.PROTECT,
        related_name='donations'
    )

    hospital = models.ForeignKey(
        'hospitals.Hospital',
        on_delete=models.PROTECT,
        related_name='donations'
    )

    donation_date = models.DateField()
    expiry_date = models.DateField(null=True, blank=True)

    units_donated = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    notes = models.TextField(blank=True)

    recorded_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name='recorded_donations'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return (
            f"{self.donor.user.username} - "
            f"{self.donation_date} - "
            f"{self.hospital.name}"
        )
