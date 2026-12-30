from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

User = get_user_model()

if admin.site.is_registered(User):
    admin.site.unregister(User)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = (
        "username",
        "email",
        "first_name",
        "last_name",
        "is_root",
        "is_staff",
        "is_active",
    )
    list_filter = ("is_root", "is_staff", "is_superuser", "is_active")
    search_fields = ("username", "email", "first_name", "last_name")
    ordering = ("username",)

    fieldsets = BaseUserAdmin.fieldsets + (
        ("StockFlow RBAC", {"fields": ("is_root",)}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("StockFlow RBAC", {"fields": ("is_root",)}),
    )
