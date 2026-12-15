
from rest_framework import serializers
from django.contrib.auth.models import User
from django.db import transaction

from accounts.models import UserProfile
from .models import Doctor


class DoctorSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        write_only=True,
        required=False
    )

    password = serializers.CharField(
        write_only=True,
        required=False,
        min_length=8
    )

    class Meta:
        model = Doctor
        exclude = ['user']

        read_only_fields = ['id', 'created_at']

        extra_kwargs = {
            'hospital': {'required': False}
        }

    def validate(self, attrs):
        request = self.context.get('request')

        hospital = attrs.get(
            'hospital',
            self.instance.hospital if self.instance else None
        )

        department = attrs.get(
            'department',
            self.instance.department if self.instance else None
        )

        if not self.instance:
            if not attrs.get('username'):
                raise serializers.ValidationError({
                    'username': 'Username is required.'
                })

            if not attrs.get('password'):
                raise serializers.ValidationError({
                    'password': 'Password is required.'
                })

            if User.objects.filter(
                username=attrs['username']
            ).exists():
                raise serializers.ValidationError({
                    'username': 'This username already exists.'
                })

        else:
            if 'username' in attrs or 'password' in attrs:
                raise serializers.ValidationError(
                    'Doctor login credentials cannot be changed here.'
                )

        if request and request.user.is_authenticated:
            role = request.user.profile.role

            if role == 'HOSPITAL_ADMIN':
                hospital = request.user.profile.hospital

                if not hospital:
                    raise serializers.ValidationError(
                        "No hospital is assigned to this admin."
                    )

                attrs['hospital'] = hospital

            elif role == 'SUPER_ADMIN' and not hospital:
                raise serializers.ValidationError({
                    'hospital': 'Please select a hospital.'
                })

        if department and hospital:
            if department.hospital_id != hospital.id:
                raise serializers.ValidationError({
                    'department':
                    'This department does not belong to the selected hospital.'
                })

        return attrs

    @transaction.atomic
    def create(self, validated_data):

        username = validated_data.pop('username')
        password = validated_data.pop('password')

        hospital = validated_data['hospital']
        phone = validated_data['phone']
        full_name = validated_data['full_name']
        email = validated_data['email']

        user = User.objects.create_user(
            username=username,
            password=password,
            email=email,
            first_name=full_name
        )

        UserProfile.objects.create(
            user=user,
            role='DOCTOR',
            phone=phone,
            hospital=hospital
        )

        doctor = Doctor.objects.create(
            user=user,
            **validated_data
        )

        return doctor
