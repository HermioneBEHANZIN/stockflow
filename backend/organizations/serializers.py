from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Company, CompanyMembership, MembershipStatusHistory, Notification

User = get_user_model()


class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ["id", "name", "created_at"]
        read_only_fields = ["id", "created_at"]


class CompanyMembershipSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    company_name = serializers.CharField(source="company.name", read_only=True)

    class Meta:
        model = CompanyMembership
        fields = [
            "id",
            "user",
            "username",
            "company",
            "company_name",
            "role",
            "status",
            "updated_at",
        ]
        read_only_fields = ["id", "status", "updated_at"]


class AssignMembershipSerializer(serializers.Serializer):
    user_id = serializers.PrimaryKeyRelatedField(queryset=User.objects.all(), source="user")
    company_id = serializers.PrimaryKeyRelatedField(queryset=Company.objects.all(), source="company")
    role = serializers.ChoiceField(choices=CompanyMembership.Role.choices)
    reason = serializers.CharField(required=False, allow_blank=True, default="")


class RevokeMembershipSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, default="")


class MembershipStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_username = serializers.CharField(source="changed_by.username", read_only=True, default=None)

    class Meta:
        model = MembershipStatusHistory
        fields = [
            "id",
            "membership",
            "old_status",
            "new_status",
            "reason",
            "changed_by",
            "changed_by_username",
            "changed_at",
        ]
        read_only_fields = fields


class NotificationSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "company", "company_name", "title", "message", "is_read", "created_at"]
        read_only_fields = ["id", "company", "company_name", "title", "message", "created_at"]
