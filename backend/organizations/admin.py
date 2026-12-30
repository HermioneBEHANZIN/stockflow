from django.contrib import admin

from .models import Company, CompanyMembership, MembershipStatusHistory, Notification


class MembershipStatusHistoryInline(admin.TabularInline):
    model = MembershipStatusHistory
    extra = 0
    can_delete = False
    readonly_fields = ("old_status", "new_status", "reason", "changed_by", "changed_at")

    def has_add_permission(self, request, obj=None):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "created_at")
    search_fields = ("name",)
    ordering = ("name",)
    readonly_fields = ("created_at",)


@admin.register(CompanyMembership)
class CompanyMembershipAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "company", "role", "status", "updated_at")
    list_filter = ("status", "role", "company")
    search_fields = ("user__username", "user__email", "company__name")
    autocomplete_fields = ("user", "company")
    readonly_fields = ("updated_at",)
    inlines = [MembershipStatusHistoryInline]


@admin.register(MembershipStatusHistory)
class MembershipStatusHistoryAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "membership",
        "old_status",
        "new_status",
        "changed_by",
        "changed_at",
    )
    list_filter = ("old_status", "new_status", "membership__company")
    search_fields = (
        "membership__user__username",
        "membership__company__name",
        "changed_by__username",
        "reason",
    )
    readonly_fields = (
        "membership",
        "old_status",
        "new_status",
        "reason",
        "changed_by",
        "changed_at",
    )
    ordering = ("-changed_at",)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("id", "recipient", "company", "title", "is_read", "created_at")
    list_filter = ("is_read", "company")
    search_fields = ("recipient__username", "company__name", "title", "message")
    readonly_fields = ("created_at",)
    ordering = ("-created_at",)
