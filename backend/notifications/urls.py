
from django.urls import path

from .views import (
    NotificationListCreateAPIView,
    NotificationDetailAPIView,
    NotificationReadUpdateAPIView,
    SendAnnouncementAPIView,
)

urlpatterns = [
    # Existing endpoints - preserved for all dashboards
    path(
        '',
        NotificationListCreateAPIView.as_view(),
        name='notification-list-create'
    ),

    path(
        '<int:pk>/',
        NotificationDetailAPIView.as_view(),
        name='notification-detail'
    ),

    # New endpoint - mark notification as read/unread
    path(
        '<int:pk>/read/',
        NotificationReadUpdateAPIView.as_view(),
        name='notification-read-update'
    ),
    path(
    'announcements/',
    SendAnnouncementAPIView.as_view(),
    name='send-announcement'
),
]
