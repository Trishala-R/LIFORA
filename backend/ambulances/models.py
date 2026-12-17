from django.db import models
from hospitals.models import Hospital
from emergency.models import EmergencyCase
from patients.models import Patient


class Ambulance(models.Model):

    AMBULANCE_TYPES = [
        ('BASIC', 'Basic Life Support'),
        ('ADVANCED', 'Advanced Life Support'),
        ('ICU', 'ICU Ambulance'),
    ]

    STATUS_CHOICES = [
        ('AVAILABLE', 'Available'),
        ('ON_TRIP', 'On Trip'),
        ('MAINTENANCE', 'Under Maintenance'),
    ]

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='ambulances'
    )

    vehicle_number = models.CharField(
        max_length=20,
        unique=True
    )

    ambulance_type = models.CharField(
        max_length=15,
        choices=AMBULANCE_TYPES
    )

    driver_name = models.CharField(max_length=150)
    driver_phone = models.CharField(max_length=15)

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default='AVAILABLE'
    )

    assigned_emergency = models.ForeignKey(
        EmergencyCase,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ambulances'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.vehicle_number} - {self.hospital.name}"

class EmergencyIncident(models.Model):

    INCIDENT_STATUS = [
        ('REPORTED', 'Reported'),
        ('CONFIRMED', 'Confirmed'),
        ('RESPONDING', 'Ambulance Responding'),
        ('RESOLVED', 'Resolved'),
        ('CANCELLED', 'Cancelled'),
    ]

    EMERGENCY_TYPES = [
        ('ACCIDENT', 'Road Accident'),
        ('CARDIAC', 'Cardiac Emergency'),
        ('BREATHING', 'Breathing Emergency'),
        ('INJURY', 'Physical Injury'),
        ('OTHER', 'Other'),
    ]

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='ambulance_incidents'
    )

    emergency_type = models.CharField(
        max_length=20,
        choices=EMERGENCY_TYPES
    )

    location = models.TextField()
    estimated_injured = models.PositiveIntegerField(default=0)

    ambulances_required = models.PositiveIntegerField(default=1)

    ambulances_assigned = models.PositiveIntegerField(default=0)

    ambulances_dispatched = models.PositiveIntegerField(default=0)

    status = models.CharField(
        max_length=15,
        choices=INCIDENT_STATUS,
        default='REPORTED'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.emergency_type} - {self.location}"


class AmbulanceRequest(models.Model):

    REQUEST_STATUS = [
        ('PENDING', 'Pending'),
        ('ACCEPTED', 'Accepted'),
        ('DISPATCHED', 'Dispatched'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    EMERGENCY_TYPES = [
        ('ACCIDENT', 'Road Accident'),
        ('CARDIAC', 'Cardiac Emergency'),
        ('BREATHING', 'Breathing Emergency'),
        ('INJURY', 'Physical Injury'),
        ('OTHER', 'Other'),
    ]

    requester_name = models.CharField(max_length=150)
    requester_phone = models.CharField(max_length=15)
    patient = models.ForeignKey(
    Patient,
    on_delete=models.SET_NULL,
    null=True,
    blank=True,
    related_name='ambulance_requests'
   )

    emergency_type = models.CharField(
        max_length=20,
        choices=EMERGENCY_TYPES
    )

    location = models.TextField()
    description = models.TextField(blank=True)

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='ambulance_requests'
    )

    incident = models.ForeignKey(
       EmergencyIncident,
       on_delete=models.SET_NULL,
       null=True,
       blank=True,
       related_name='requests'
  )

    ambulance = models.ForeignKey(
        Ambulance,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='requests'
    )

    status = models.CharField(
        max_length=15,
        choices=REQUEST_STATUS,
        default='PENDING'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.requester_name} - {self.status}"