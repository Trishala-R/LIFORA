
from rest_framework.permissions import BasePermission
from accounts.models import UserProfile


class HasLiforaRole(BasePermission):

    allowed_roles = []

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        try:
            profile = user.profile
        except UserProfile.DoesNotExist:
            return False

        return profile.role in self.allowed_roles


class IsSuperAdmin(HasLiforaRole):
    allowed_roles = ['SUPER_ADMIN']


class IsHospitalAdmin(HasLiforaRole):
    allowed_roles = ['HOSPITAL_ADMIN']


class IsDoctor(HasLiforaRole):
    allowed_roles = ['DOCTOR']


class IsPatient(HasLiforaRole):
    allowed_roles = ['PATIENT']


class IsBloodDonor(HasLiforaRole):
    allowed_roles = ['BLOOD_DONOR']


class IsAdminRole(HasLiforaRole):
    allowed_roles = ['SUPER_ADMIN', 'HOSPITAL_ADMIN']
