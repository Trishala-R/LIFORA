
from rest_framework import serializers
from .models import Department


class DepartmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Department
        fields = '__all__'
        extra_kwargs = {
            'hospital': {'required': False}
        }
        validators = []

    def validate(self, attrs):
        request = self.context.get('request')

        hospital = attrs.get(
            'hospital',
            self.instance.hospital if self.instance else None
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

        department_code = attrs.get(
            'department_code',
            self.instance.department_code if self.instance else None
        )

        if hospital and department_code:
            existing = Department.objects.filter(
                hospital=hospital,
                department_code=department_code
            )

            if self.instance:
                existing = existing.exclude(pk=self.instance.pk)

            if existing.exists():
                raise serializers.ValidationError({
                    'department_code':
                        'This department code already exists in this hospital.'
                })

        return attrs
