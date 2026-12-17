
from rest_framework import serializers
from django.contrib.auth.models import User
from django.db import transaction

from accounts.models import UserProfile
from .models import Patient


# Serializer for viewing and updating existing patients
class PatientSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source='user.username',
        read_only=True
    )
    first_name = serializers.CharField(
        source='user.first_name',
        read_only=True
    )
    last_name = serializers.CharField(
        source='user.last_name',
        read_only=True
    )
    email = serializers.EmailField(
        source='user.email',
        read_only=True
    )
    phone = serializers.CharField(
        source='user.profile.phone',
        read_only=True
    )

    class Meta:
        model = Patient
        fields = '__all__'
        read_only_fields = ['user', 'created_at']


# Serializer for registering new patients
class PatientRegistrationSerializer(serializers.Serializer):

    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)

    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True
    )
    email = serializers.EmailField(
        required=False,
        allow_blank=True
    )

    phone = serializers.CharField(
        max_length=15,
        required=False,
        allow_blank=True
    )

    date_of_birth = serializers.DateField(required=False, allow_null=True)
    gender = serializers.ChoiceField(
        choices=Patient.GENDER_CHOICES,
        required=False
    )

    address = serializers.CharField(required=False, allow_blank=True)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    state = serializers.CharField(max_length=100, required=False, allow_blank=True)
    pincode = serializers.CharField(max_length=10, required=False, allow_blank=True)

    emergency_contact_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True
    )

    emergency_contact_phone = serializers.CharField(
        max_length=15,
        required=False,
        allow_blank=True
    )

    blood_group = serializers.CharField(
        max_length=5,
        required=False,
        allow_blank=True
    )

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "This username is already taken."
            )
        return value

    @transaction.atomic
    def create(self, validated_data):

        password = validated_data.pop('password')
        username = validated_data.pop('username')
        phone = validated_data.pop('phone', '')

        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name', '')
        email = validated_data.pop('email', '')

        user = User.objects.create_user(
            username=username,
            password=password,
            first_name=first_name,
            last_name=last_name,
            email=email
        )

        UserProfile.objects.create(
            user=user,
            role='PATIENT',
            phone=phone
        )

        patient = Patient.objects.create(
            user=user,
            **validated_data
        )

        return patient

    def to_representation(self, instance):
        return {
            'id': instance.id,
            'username': instance.user.username,
            'first_name': instance.user.first_name,
            'last_name': instance.user.last_name,
            'email': instance.user.email,
            'phone': instance.user.profile.phone,
            'date_of_birth': instance.date_of_birth,
            'gender': instance.gender,
            'address': instance.address,
            'city': instance.city,
            'state': instance.state,
            'pincode': instance.pincode,
            'emergency_contact_name': instance.emergency_contact_name,
            'emergency_contact_phone': instance.emergency_contact_phone,
            'blood_group': instance.blood_group,
        }
