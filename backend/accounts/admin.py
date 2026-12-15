
from django.contrib import admin
from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'hospital', 'phone')
    list_filter = ('role', 'hospital')
    search_fields = ('user__username', 'phone')
