from django.contrib import admin
from .models import (
    BloodDonor,
    BloodInventory,
    BloodRequest,
    DonorResponse,
    BloodReservation
)

admin.site.register(BloodDonor)
admin.site.register(BloodInventory)
admin.site.register(BloodRequest)
admin.site.register(DonorResponse)
admin.site.register(BloodReservation)