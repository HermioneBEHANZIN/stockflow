from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Company, CompanyMembership, MembershipStatusHistory, Notification
from .permissions import IsRoot
from .serializers import (
    AssignMembershipSerializer,
    CompanyMembershipSerializer,
    CompanySerializer,
    MembershipStatusHistorySerializer,
    NotificationSerializer,
    RevokeMembershipSerializer,
)
from .services import assign_or_update_membership, revoke_membership


class CompanyViewSet(viewsets.ModelViewSet):
    queryset = Company.objects.all().order_by("name")
    serializer_class = CompanySerializer
    permission_classes = [IsRoot]


class MembershipViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = CompanyMembership.objects.select_related("user", "company").order_by("company__name", "user__username")
    serializer_class = CompanyMembershipSerializer
    permission_classes = [IsRoot]

    @action(detail=False, methods=["post"], url_path="assign")
    def assign(self, request):
        serializer = AssignMembershipSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        membership = assign_or_update_membership(
            user=serializer.validated_data["user"],
            company=serializer.validated_data["company"],
            role=serializer.validated_data["role"],
            changed_by=request.user,
            reason=serializer.validated_data["reason"],
        )
        return Response(CompanyMembershipSerializer(membership).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="revoke")
    def revoke(self, request, pk=None):
        membership = self.get_object()
        serializer = RevokeMembershipSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        membership = revoke_membership(
            membership=membership,
            changed_by=request.user,
            reason=serializer.validated_data["reason"],
        )
        return Response(CompanyMembershipSerializer(membership).data, status=status.HTTP_200_OK)


class MembershipHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MembershipStatusHistory.objects.select_related("membership__user", "membership__company", "changed_by")
    serializer_class = MembershipStatusHistorySerializer
    permission_classes = [IsRoot]


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.select_related("company").filter(recipient=self.request.user)

    @action(detail=True, methods=["post"], url_path="mark-read")
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=["is_read"])
        return Response(NotificationSerializer(notification).data, status=status.HTTP_200_OK)
