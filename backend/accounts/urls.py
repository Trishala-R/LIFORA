
from django.urls import path
from .views import (
    login_api,
    register_api,
    user_list_api,
    user_detail_api,
)

urlpatterns = [
    path('login/', login_api, name='login-api'),
    path('register/', register_api, name='register-api'),
    path('users/', user_list_api, name='user-list-api'),
    path(
        'users/<int:user_id>/',
        user_detail_api,
        name='user-detail-api'
    ),
]
