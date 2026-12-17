
from rest_framework import serializers
from django.contrib.auth.models import User
from django.db import transaction
from hospitals.models import Hospital
from accounts.models import UserProfile
from .models import (
    BloodDonor,
    BloodInventory,
    BloodRequest,
    DonorResponse,
    Donation
)



class BloodDonorRegistrationSerializer(serializers.ModelSerializer):

    username = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True)
    email = serializers.EmailField(write_only=True, required=False)

    class Meta:
        model = BloodDonor
        fields = [
            'id',
            'username',
            'password',
            'email',
            'blood_group',
            'city',
            'state',
            'last_donation_date'
        ]
        read_only_fields = ['id']

    def validate_password(self, value):
        from django.contrib.auth.password_validation import validate_password

        validate_password(value)
        return value

    def validate_last_donation_date(self, value):
        from django.utils import timezone

        if value and value > timezone.localdate():
            raise serializers.ValidationError(
                "Last donation date cannot be in the future."
            )

        return value

    @transaction.atomic
    def create(self, validated_data):

        username = validated_data.pop('username')
        password = validated_data.pop('password')
        email = validated_data.pop('email', '')

        if User.objects.filter(username=username).exists():
            raise serializers.ValidationError({
                'username': 'This username already exists.'
            })

        user = User.objects.create_user(
            username=username,
            password=password,
            email=email
        )

        UserProfile.objects.create(
            user=user,
            role='BLOOD_DONOR'
        )

        donor = BloodDonor.objects.create(
            user=user,
            **validated_data
        )

        return donor





class BloodDonorSerializer(serializers.ModelSerializer):
    donor_name = serializers.CharField(
        source='user.username',
        read_only=True
    )

    class Meta:
        model = BloodDonor
        fields = [
            'id',
            'donor_name',
            'user',
            'blood_group',
            'city',
            'state',
            'is_available',
            'last_donation_date',
            'created_at',
        ]


class BloodDonorProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = BloodDonor
        fields = [
            'id',
            'blood_group',
            'city',
            'state',
            'is_available',
            'last_donation_date',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'blood_group',
            'created_at'
        ]

    def validate_last_donation_date(self, value):
        from django.utils import timezone

        if value and value > timezone.localdate():
            raise serializers.ValidationError(
                "Last donation date cannot be in the future."
            )

        return value




class BloodInventorySerializer(serializers.ModelSerializer):

    class Meta:
        model = BloodInventory
        fields = '__all__'
        read_only_fields = [
            'id',
            'units_reserved',
            'updated_at',
        ]
        extra_kwargs = {
            'hospital': {'required': False}
        }

    def validate(self, attrs):
        from django.utils import timezone

        request = self.context.get('request')

        hospital = attrs.get(
            'hospital',
            self.instance.hospital if self.instance else None
        )

        if request:
            role = request.user.profile.role

            if role == 'HOSPITAL_ADMIN':
                own_hospital = request.user.profile.hospital

                if not own_hospital:
                    raise serializers.ValidationError({
                        'hospital': 'Your account is not assigned to a hospital.'
                    })

                if hospital and hospital != own_hospital:
                    raise serializers.ValidationError({
                        'hospital': 'You can manage inventory only for your own hospital.'
                    })

                attrs['hospital'] = own_hospital
                hospital = own_hospital

            elif role == 'SUPER_ADMIN':
                if not hospital:
                    raise serializers.ValidationError({
                        'hospital': 'Hospital is required.'
                    })

        if self.instance:
            if hospital != self.instance.hospital:
                raise serializers.ValidationError({
                    'hospital': 'Hospital cannot be changed after creating inventory.'
                })

            if (
                'blood_group' in attrs
                and attrs['blood_group'] != self.instance.blood_group
            ):
                raise serializers.ValidationError({
                    'blood_group': 'Blood group cannot be changed after creating inventory.'
                })

        units_available = attrs.get(
            'units_available',
            self.instance.units_available if self.instance else 0
        )

        units_reserved = (
            self.instance.units_reserved if self.instance else 0
        )

        expiry_date = attrs.get(
            'expiry_date',
            self.instance.expiry_date if self.instance else None
        )

        if units_reserved > units_available:
            raise serializers.ValidationError({
                'units_available': 'Available units cannot be less than reserved units.'
            })

        if (
            expiry_date
            and expiry_date < timezone.localdate()
            and units_available > units_reserved
        ):
            raise serializers.ValidationError({
                'expiry_date': 'Expired blood inventory cannot contain usable stock.'
            })

        return attrs


class BloodRequestSerializer(serializers.ModelSerializer):

    hospital = serializers.PrimaryKeyRelatedField(
        queryset=BloodRequest._meta.get_field(
            'hospital'
        ).remote_field.model.objects.all(),
        required=False
    )

    class Meta:
        model = BloodRequest
        fields = '__all__'
        read_only_fields = [
            'id',
            'status',
            'requested_at',
        ]

    def validate_units_required(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "At least 1 unit of blood must be requested."
            )
        return value

    def validate(self, attrs):
        request = self.context.get('request')

        if self.instance:
            if self.instance.status != 'PENDING':
                raise serializers.ValidationError({
                    'detail': (
                        'Only pending blood requests can be updated.'
                    )
                })

            supplied_hospital = attrs.get('hospital')

            if (
                supplied_hospital
                and supplied_hospital != self.instance.hospital
            ):
                raise serializers.ValidationError({
                    'hospital': (
                        'Hospital cannot be changed after creating a request.'
                    )
                })

            attrs['hospital'] = self.instance.hospital

        hospital = attrs.get(
            'hospital',
            self.instance.hospital if self.instance else None
        )

        if request:
            role = request.user.profile.role

            if role == 'HOSPITAL_ADMIN':
                own_hospital = request.user.profile.hospital

                if not own_hospital:
                    raise serializers.ValidationError({
                        'hospital': 'Your account is not assigned to a hospital.'
                    })

                if hospital and hospital != own_hospital:
                    raise serializers.ValidationError({
                        'hospital': (
                            'You can create requests only for your own hospital.'
                        )
                    })

                attrs['hospital'] = own_hospital
                hospital = own_hospital

            elif role == 'SUPER_ADMIN':
                if self.instance is None and not hospital:
                    raise serializers.ValidationError({
                        'hospital': 'Hospital is required.'
                    })

        emergency_case = attrs.get(
            'emergency_case',
            self.instance.emergency_case if self.instance else None
        )

        if emergency_case and hospital:
            if emergency_case.hospital_id != hospital.id:
                raise serializers.ValidationError({
                    'emergency_case': (
                        'Emergency case must belong to the same hospital.'
                    )
                })

        return attrs




class DonorResponseSerializer(serializers.ModelSerializer):

    donor = serializers.PrimaryKeyRelatedField(
        queryset=BloodDonor.objects.all(),
        required=False
    )

    class Meta:
        model = DonorResponse
        fields = '__all__'
        validators = []

    def get_fields(self):
        fields = super().get_fields()

        fields['donor'].read_only = True
        fields['responded_at'].read_only = True

        if self.instance:
            fields['blood_request'].read_only = True

        return fields

    def validate(self, attrs):
        if self.instance:
            if self.instance.response != 'PENDING':
                raise serializers.ValidationError({
                    'response': 'You have already submitted your final response.'
                })

            if self.instance.blood_request.status != 'PENDING':
                raise serializers.ValidationError({
                    'response': 'This blood request is no longer accepting responses.'
                })

            new_response = attrs.get('response')

            if new_response not in ['ACCEPTED', 'DECLINED']:
                raise serializers.ValidationError({
                    'response': 'Choose ACCEPTED or DECLINED.'
                })

        else:
            response = attrs.get('response', 'PENDING')

            if response not in ['PENDING', 'ACCEPTED', 'DECLINED']:
                raise serializers.ValidationError({
                    'response': 'Invalid donor response.'
                })

        return attrs

    def update(self, instance, validated_data):
        from django.utils import timezone

        instance.response = validated_data['response']
        instance.responded_at = timezone.now()
        instance.save(update_fields=['response', 'responded_at'])

        return instance




class DonationSerializer(serializers.ModelSerializer):

    donor = serializers.PrimaryKeyRelatedField(
        queryset=BloodDonor.objects.all()
    )

    hospital = serializers.PrimaryKeyRelatedField(
        queryset=Hospital.objects.all(),
        required=False
    )

    expiry_date = serializers.DateField(
        required=True,
        allow_null=False
    )

    donor_name = serializers.CharField(
        source='donor.user.username',
        read_only=True
    )

    hospital_name = serializers.CharField(
        source='hospital.name',
        read_only=True
    )

    hospital_address = serializers.CharField(
        source='hospital.address',
        read_only=True
    )

    hospital_city = serializers.CharField(
        source='hospital.city',
        read_only=True
    )

    hospital_state = serializers.CharField(
        source='hospital.state',
        read_only=True
    )

    hospital_pincode = serializers.CharField(
        source='hospital.pincode',
        read_only=True
    )

    recorded_by_name = serializers.CharField(
        source='recorded_by.username',
        read_only=True
    )

    class Meta:
        model = Donation
        fields = [
            'id',
            'donor',
            'donor_name',
            'hospital',
            'hospital_name',
            'hospital_address',
            'hospital_city',
            'hospital_state',
            'hospital_pincode',
            'donation_date',
            'expiry_date',
            'units_donated',
            'notes',
            'recorded_by',
            'recorded_by_name',
            'created_at',
        ]

        read_only_fields = [
            'id',
            'recorded_by',
            'created_at',
        ]

    def validate_donation_date(self, value):
        from django.utils import timezone

        if value > timezone.localdate():
            raise serializers.ValidationError(
                'Donation date cannot be in the future.'
            )

        return value

    def validate(self, attrs):
        donation_date = attrs.get(
            'donation_date',
            self.instance.donation_date if self.instance else None
        )

        expiry_date = attrs.get(
            'expiry_date',
            self.instance.expiry_date if self.instance else None
        )

        if donation_date and expiry_date:
            if expiry_date <= donation_date:
                raise serializers.ValidationError({
                    'expiry_date': (
                        'Expiry date must be after the donation date.'
                    )
                })

        return attrs


