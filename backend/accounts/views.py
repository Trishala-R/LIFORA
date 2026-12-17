
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from accounts.models import UserProfile
from rest_framework.decorators import permission_classes
from accounts.permissions import IsSuperAdmin

@api_view(['POST'])
def login_api(request):

    username = request.data.get('username')
    password = request.data.get('password')

    user = authenticate(username=username, password=password)

    if user is not None and user.is_active:

        token, created = Token.objects.get_or_create(user=user)

        try:
            role = user.profile.role
        except UserProfile.DoesNotExist:
            role = None

        return Response({
            'token': token.key,
            'username': user.username,
            'role': role
        })

    return Response(
        {'error': 'Invalid username or password'},
        status=status.HTTP_401_UNAUTHORIZED
    )

@api_view(['POST'])
def register_api(request):
    username = request.data.get('email', '').strip()
    email = request.data.get('email', '').strip()
    password = request.data.get('password', '')
    phone = request.data.get('phone', '').strip()
    role = request.data.get('role', 'PATIENT')

    if not username or not password:
        return Response(
            {'error': 'Email and password are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if role not in ['PATIENT', 'BLOOD_DONOR']:
        return Response(
            {'error': 'Invalid registration role'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {'error': 'This email is already registered'},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password
    )

    UserProfile.objects.create(
        user=user,
        role=role,
        phone=phone
    )

    return Response(
        {
            'message': 'Registration successful',
            'username': user.username,
            'role': role
        },
        status=status.HTTP_201_CREATED
    )




@api_view(['GET'])
@permission_classes([IsSuperAdmin])
def user_list_api(request):

    users = User.objects.select_related(
        'profile',
        'profile__hospital'
    ).all().order_by('-date_joined')

    user_data = []

    for user in users:

        try:
            profile = user.profile
            role = profile.role
            phone = profile.phone
            hospital = profile.hospital.name if profile.hospital else None
            created_at = profile.created_at.isoformat()

        except UserProfile.DoesNotExist:
            role = None
            phone = ''
            hospital = None
            created_at = None

        user_data.append({
            'id': user.id,
            'username': user.username,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'full_name': user.get_full_name(),
            'email': user.email,
            'phone': phone,
            'role': role,
            'hospital': hospital,
            'is_active': user.is_active,
            'created_at': created_at,
        })

    return Response(user_data, status=status.HTTP_200_OK)

@api_view(['GET', 'PATCH'])
@permission_classes([IsSuperAdmin])
def user_detail_api(request, user_id):
    try:
        user = User.objects.select_related(
            'profile',
            'profile__hospital'
        ).get(id=user_id)
    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    if request.method == 'PATCH':
        data = request.data

        if 'first_name' in data:
            user.first_name = data['first_name']

        if 'last_name' in data:
            user.last_name = data['last_name']

        if 'email' in data:
            user.email = data['email']

        if 'is_active' in data:
            user.is_active = data['is_active']

        user.save()

        try:
            profile = user.profile
        except UserProfile.DoesNotExist:
            profile = None

        if profile:
            if 'phone' in data:
                profile.phone = data['phone']

            if 'role' in data:
                allowed_roles = [
                    'SUPER_ADMIN',
                    'HOSPITAL_ADMIN',
                    'DOCTOR',
                    'PATIENT',
                    'BLOOD_DONOR'
                ]

                if data['role'] not in allowed_roles:
                    return Response(
                        {'error': 'Invalid role'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                profile.role = data['role']

            if 'hospital_id' in data:
                from hospitals.models import Hospital

                hospital_id = data['hospital_id']

                if hospital_id in [None, '']:
                    profile.hospital = None
                else:
                    try:
                        profile.hospital = Hospital.objects.get(
                            id=hospital_id
                        )
                    except Hospital.DoesNotExist:
                        return Response(
                            {'error': 'Hospital not found'},
                            status=status.HTTP_400_BAD_REQUEST
                        )

            profile.save()

    try:
        profile = user.profile
        role = profile.role
        phone = profile.phone
        hospital = profile.hospital
        hospital_name = hospital.name if hospital else None
        hospital_id = hospital.id if hospital else None
        profile_created_at = profile.created_at.isoformat()
    except UserProfile.DoesNotExist:
        role = None
        phone = ''
        hospital_name = None
        hospital_id = None
        profile_created_at = None

    return Response({
        'id': user.id,
        'username': user.username,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'full_name': user.get_full_name(),
        'email': user.email,
        'phone': phone,
        'role': role,
        'hospital': hospital_name,
        'hospital_id': hospital_id,
        'is_active': user.is_active,
        'created_at': profile_created_at,
        'date_joined': user.date_joined.isoformat()
    }, status=status.HTTP_200_OK)
