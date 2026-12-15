
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from accounts.models import UserProfile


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
