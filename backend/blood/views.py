from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.exceptions import ValidationError
from django.db import transaction
from django.db.models import F
from django.db import models
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from accounts.permissions import IsSuperAdmin, IsBloodDonor, IsHospitalAdmin
from .models import (
    BloodDonor, BloodInventory, BloodRequest, DonorResponse, BloodReservation, Donation
)
from .serializers import (
    BloodDonorRegistrationSerializer,
    BloodDonorSerializer,
    BloodDonorProfileSerializer,
    BloodInventorySerializer,
    BloodRequestSerializer,
    DonorResponseSerializer,
    DonationSerializer
)
# Blood Donor Registration
class BloodDonorRegistrationAPIView(generics.CreateAPIView):
    serializer_class = BloodDonorRegistrationSerializer
    permission_classes = [AllowAny]
# Blood Donor APIs
class BloodDonorListCreateAPIView(generics.ListAPIView):
    queryset = BloodDonor.objects.all()
    serializer_class = BloodDonorSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

class BloodDonorDetailAPIView(generics.RetrieveUpdateAPIView):
    queryset = BloodDonor.objects.all()
    serializer_class = BloodDonorSerializer
    permission_classes = [IsSuperAdmin]

# Donor Own Profile API
class BloodDonorProfileAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = BloodDonorProfileSerializer
    permission_classes = [IsBloodDonor]

    def get_queryset(self):
        return BloodDonor.objects.filter(user=self.request.user)

    def get_object(self):
        return self.get_queryset().get(user=self.request.user)


# Blood Inventory APIs
class BloodInventoryListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = BloodInventorySerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return BloodInventory.objects.all()

        return BloodInventory.objects.filter(
            hospital=user.profile.hospital
        )

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            serializer.save(hospital=user.profile.hospital)
        else:
            serializer.save()


class BloodInventoryDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = BloodInventorySerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return BloodInventory.objects.all()

        return BloodInventory.objects.filter(
            hospital=user.profile.hospital
        )

    def perform_destroy(self, instance):
        if instance.units_reserved > 0:
            raise ValidationError(
                'Cannot delete inventory while blood units are reserved.'
            )

        instance.delete()

# Blood Request APIs

class BloodRequestListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = BloodRequestSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsBloodDonor)()]

        return [(IsSuperAdmin | IsHospitalAdmin)()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return BloodRequest.objects.all()

        elif user.profile.role == 'HOSPITAL_ADMIN':
            return BloodRequest.objects.filter(
                hospital=user.profile.hospital
            )

        elif user.profile.role == 'BLOOD_DONOR':
            return BloodRequest.objects.filter(
                status='PENDING'
            )

        return BloodRequest.objects.none()

    def perform_create(self, serializer):
        user = self.request.user

        if user.profile.role == 'HOSPITAL_ADMIN':
            if not user.profile.hospital:
                raise ValidationError({
                    "detail": "Your account is not assigned to a hospital."
                })

            serializer.save(hospital=user.profile.hospital)

        else:
            serializer.save()



class BloodRequestDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = BloodRequestSerializer

    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return BloodRequest.objects.all()

        return BloodRequest.objects.filter(
            hospital=user.profile.hospital
        )


class BloodRequestApprovalAPIView(generics.GenericAPIView):

    serializer_class = BloodRequestSerializer
    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return BloodRequest.objects.all()

        return BloodRequest.objects.filter(
            hospital=user.profile.hospital
        )

    @transaction.atomic
    def post(self, request, pk):

        blood_request = self.get_queryset().select_for_update().filter(
            pk=pk
        ).first()

        if not blood_request:
            raise ValidationError("Blood request not found.")

        if blood_request.status != 'PENDING':
            raise ValidationError(
                "Only pending blood requests can be approved."
            )

        today = timezone.localdate()

        inventory_items = list(
            BloodInventory.objects.select_for_update().filter(
                hospital=blood_request.hospital,
                blood_group=blood_request.blood_group
            ).filter(
                models.Q(expiry_date__gte=today) |
                models.Q(expiry_date__isnull=True)
            ).order_by(
                F('expiry_date').asc(nulls_last=True),
                'id'
            )
        )

        remaining_units = blood_request.units_required
        allocations = []

        for inventory in inventory_items:

            usable_units = (
                inventory.units_available -
                inventory.units_reserved
            )

            if usable_units <= 0:
                continue

            units_to_reserve = min(
                usable_units,
                remaining_units
            )

            allocations.append(
                (inventory, units_to_reserve)
            )

            remaining_units -= units_to_reserve

            if remaining_units == 0:
                break

        if remaining_units > 0:
            raise ValidationError(
                "Insufficient unexpired blood inventory to approve this request."
            )

        for inventory, units in allocations:

            inventory.units_reserved += units
            inventory.save(update_fields=['units_reserved'])

            BloodReservation.objects.create(
                blood_request=blood_request,
                inventory=inventory,
                units_reserved=units
            )

        blood_request.status = 'APPROVED'
        blood_request.save(update_fields=['status'])

        return Response(
            {
                'message': 'Blood request approved successfully.',
                'request_id': blood_request.id,
                'status': blood_request.status,
                'units_reserved': blood_request.units_required
            },
            status=status.HTTP_200_OK
        )


class BloodRequestFulfillmentAPIView(generics.GenericAPIView):
    serializer_class = BloodRequestSerializer

    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return BloodRequest.objects.all()

        return BloodRequest.objects.filter(
            hospital=user.profile.hospital
        )

    @transaction.atomic
    def post(self, request, pk):

        blood_request = self.get_queryset().select_for_update().filter(
            pk=pk
        ).first()

        if not blood_request:
            raise ValidationError("Blood request not found.")

        if blood_request.status != 'APPROVED':
            raise ValidationError(
                "Only approved blood requests can be fulfilled."
            )

        reservations = list(
            BloodReservation.objects.select_for_update().filter(
                blood_request=blood_request
            ).order_by('id')
        )

        total_reserved = sum(
            reservation.units_reserved
            for reservation in reservations
        )

        if total_reserved != blood_request.units_required:
            raise ValidationError(
                "Reservation records do not match the requested units."
            )

        for reservation in reservations:

            inventory = BloodInventory.objects.select_for_update().get(
                pk=reservation.inventory_id
            )

            if (
                inventory.units_reserved < reservation.units_reserved
                or inventory.units_available < reservation.units_reserved
            ):
                raise ValidationError(
                    "Inventory reservation is inconsistent. Fulfilment stopped."
                )

            inventory.units_available -= reservation.units_reserved
            inventory.units_reserved -= reservation.units_reserved

            inventory.save(
                update_fields=[
                    'units_available',
                    'units_reserved',
                    'updated_at'
                ]
            )

        blood_request.status = 'FULFILLED'
        blood_request.save(update_fields=['status'])

        return Response(
            {
                'message': 'Blood request fulfilled successfully.',
                'request_id': blood_request.id,
                'status': blood_request.status,
                'units_fulfilled': total_reserved
            },
            status=status.HTTP_200_OK
        )

class BloodRequestCancellationAPIView(generics.GenericAPIView):
    serializer_class = BloodRequestSerializer

    permission_classes = [IsSuperAdmin | IsHospitalAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return BloodRequest.objects.all()

        return BloodRequest.objects.filter(
            hospital=user.profile.hospital
        )

    @transaction.atomic
    def post(self, request, pk):

        blood_request = self.get_queryset().select_for_update().filter(
            pk=pk
        ).first()

        if not blood_request:
            raise ValidationError("Blood request not found.")

        if blood_request.status not in ['PENDING', 'APPROVED']:
            raise ValidationError(
                "Only pending or approved requests can be cancelled."
            )

        if blood_request.status == 'APPROVED':

            reservations = BloodReservation.objects.select_for_update().filter(
                blood_request=blood_request
            )

            for reservation in reservations:

                inventory = BloodInventory.objects.select_for_update().get(
                    pk=reservation.inventory_id
                )

                if inventory.units_reserved < reservation.units_reserved:
                    raise ValidationError(
                        "Inventory reservation is inconsistent."
                    )

                inventory.units_reserved -= reservation.units_reserved

                inventory.save(
                    update_fields=['units_reserved', 'updated_at']
                )

        blood_request.status = 'CANCELLED'
        blood_request.save(update_fields=['status'])

        return Response(
            {
                'message': 'Blood request cancelled successfully.',
                'request_id': blood_request.id,
                'status': blood_request.status
            },
            status=status.HTTP_200_OK
        )

# Donor Response APIs


class DonorResponseListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = DonorResponseSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsBloodDonor)()]

        return [IsBloodDonor()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return DonorResponse.objects.all()

        return DonorResponse.objects.filter(donor__user=user)

    def perform_create(self, serializer):
        user = self.request.user
        donor = BloodDonor.objects.get(user=user)

        blood_request = serializer.validated_data['blood_request']

        if blood_request.status != 'PENDING':
            raise ValidationError({
                "detail": "This blood request is no longer accepting responses."
            })

        if DonorResponse.objects.filter(
            donor=donor,
            blood_request=blood_request
        ).exists():
            raise ValidationError({
                "detail": "You have already responded to this blood request."
            })

        response = serializer.validated_data.get('response', 'PENDING')

        if response in ['ACCEPTED', 'DECLINED']:
            serializer.save(
                donor=donor,
                responded_at=timezone.now()
            )
        else:
            serializer.save(donor=donor)

class DonorResponseDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = DonorResponseSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsBloodDonor)()]

        return [IsBloodDonor()]

    def get_queryset(self):
        user = self.request.user

        if user.profile.role == 'SUPER_ADMIN':
            return DonorResponse.objects.all()

        return DonorResponse.objects.filter(
            donor__user=user
        )

# Donation History API

class DonationListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DonationSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin | IsBloodDonor)()]

        return [(IsSuperAdmin | IsHospitalAdmin)()]

    def get_queryset(self):
        user = self.request.user
        role = user.profile.role

        queryset = Donation.objects.select_related(
            'donor',
            'donor__user',
            'hospital',
            'recorded_by'
        ).order_by('-donation_date', '-created_at')

        if role == 'SUPER_ADMIN':
            return queryset

        if role == 'HOSPITAL_ADMIN':
            return queryset.filter(
                hospital=user.profile.hospital
            )

        if role == 'BLOOD_DONOR':
            return queryset.filter(
                donor__user=user
            )

        return Donation.objects.none()

    
    @transaction.atomic
    def perform_create(self, serializer):
        user = self.request.user

        # Identify the hospital
        if user.profile.role == 'HOSPITAL_ADMIN':
            hospital = user.profile.hospital

            if not hospital:
                raise ValidationError(
                    'Your account is not assigned to a hospital.'
                )

            donation = serializer.save(
                hospital=hospital,
                recorded_by=user
            )

        else:
            donation = serializer.save(
                recorded_by=user
            )

            hospital = donation.hospital

        # Get the donor's blood group
        blood_group = donation.donor.blood_group

        # Find matching inventory for this hospital,
        # blood group and expiry date
        inventory = BloodInventory.objects.select_for_update().filter(
            hospital=hospital,
            blood_group=blood_group,
            expiry_date=donation.expiry_date
        ).first()

        if inventory:
            inventory.units_available = (
                F('units_available') + donation.units_donated
            )
            inventory.save(update_fields=['units_available', 'updated_at'])
            inventory.refresh_from_db()
        else:
            BloodInventory.objects.create(
                hospital=hospital,
                blood_group=blood_group,
                units_available=donation.units_donated,
                units_reserved=0,
                expiry_date=donation.expiry_date
            )

        # Update donor's latest donation date
        donor = donation.donor

        if (
            donor.last_donation_date is None
            or donation.donation_date > donor.last_donation_date
        ):
            donor.last_donation_date = donation.donation_date
            donor.save(update_fields=['last_donation_date'])

