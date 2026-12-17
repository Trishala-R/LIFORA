
from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    hospital_name = serializers.CharField(
        source='hospital.name',
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ('created_at', 'created_by')
