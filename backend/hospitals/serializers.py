
from rest_framework import serializers
from django.contrib.auth.models import User
from django.db import transaction

from accounts.models import UserProfile
from .models import Hospital


class HospitalSerializer(serializers.ModelSerializer):

    admin_username = serializers.CharField(
        write_only=True,
        required=False
    )

    admin_password = serializers.CharField(
        write_only=True,
        required=False,
        min_length=8
    )

    admin_phone = serializers.CharField(
        write_only=True,
        required=False
    )

    class Meta:
        model = Hospital
        fields = '__all__'

    def validate(self, attrs):
        if not self.instance:
            if not attrs.get('admin_username'):
                raise serializers.ValidationError({
                    'admin_username': 'Hospital Admin username is required.'
                })

            if not attrs.get('admin_password'):
                raise serializers.ValidationError({
                    'admin_password': 'Hospital Admin password is required.'
                })

            if User.objects.filter(
                username=attrs['admin_username']
            ).exists():
                raise serializers.ValidationError({
                    'admin_username': 'This username already exists.'
                })

        return attrs

    @transaction.atomic
    def create(self, validated_data):

        admin_username = validated_data.pop('admin_username')
        admin_password = validated_data.pop('admin_password')
        admin_phone = validated_data.pop('admin_phone', '')

        hospital = Hospital.objects.create(**validated_data)

        user = User.objects.create_user(
            username=admin_username,
            password=admin_password,
            email=hospital.email,
            first_name=f'{hospital.name} Admin'
        )

        UserProfile.objects.create(
            user=user,
            role='HOSPITAL_ADMIN',
            phone=admin_phone or hospital.phone,
            hospital=hospital
        )

        return hospital
