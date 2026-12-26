from django.contrib import admin

from devauth.models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'display_name', 'five_s_role', 'five_s_mfs', 'five_s_shifts')
    list_filter = ('five_s_role',)
    search_fields = ('user__username', 'display_name')
