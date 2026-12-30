from django.contrib.auth import get_user_model, login
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from organizations.models import (
    Company,
    CompanyMembership,
    MembershipAssignmentHistory,
    MembershipStatusHistory,
    Notification,
)

User = get_user_model()


class IsRootUser(IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and bool(
            getattr(request.user, "is_root", False)
        )


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        full_name = (request.data.get("full_name") or "").strip()
        email = (request.data.get("email") or "").strip().lower()
        password = request.data.get("password") or ""
        username = (request.data.get("username") or "").strip()

        if not email or len(password) < 8:
            return Response(
                {"detail": "Email et mot de passe (8+ caractères) sont requis."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not username:
            base_username = email.split("@")[0].replace(".", "_").replace("-", "_")
            candidate = base_username or "user"
            counter = 1
            while User.objects.filter(username__iexact=candidate).exists():
                candidate = f"{base_username}_{counter}"
                counter += 1
            username = candidate

        if User.objects.filter(username__iexact=username).exists():
            return Response(
                {"detail": "Ce nom d'utilisateur est déjà pris."},
                status=status.HTTP_409_CONFLICT,
            )

        if User.objects.filter(email__iexact=email).exists():
            return Response(
                {"detail": "Cet email est déjà utilisé."},
                status=status.HTTP_409_CONFLICT,
            )

        parts = full_name.split(" ", 1) if full_name else []
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=parts[0] if parts else "",
            last_name=parts[1] if len(parts) > 1 else "",
            is_root=False,
            is_active=True,
        )
        login(request, user)

        return Response(
            {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "full_name": f"{user.first_name} {user.last_name}".strip() or user.username,
                "is_root": False,
                "status_message": (
                    "Vous êtes bien connecté à StockFlow. "
                    "Votre compte pourra éventuellement être affecté à une entreprise."
                ),
                "companies": [],
            },
            status=status.HTTP_201_CREATED,
        )


class RootCompanyListCreateView(APIView):
    permission_classes = [IsRootUser]

    def get(self, request):
        qs = Company.objects.order_by("-created_at", "name")
        if request.query_params.get("mine") == "1":
            qs = qs.filter(created_by=request.user)

        data = [
            {
                "id": company.id,
                "name": company.name,
                "created_by": company.created_by.username if company.created_by else None,
                "created_at": company.created_at,
                "active_members_count": company.memberships.filter(
                    status=CompanyMembership.Status.ACTIVE
                ).count(),
            }
            for company in qs
        ]
        return Response(data)

    def post(self, request):
        name = (request.data.get("name") or "").strip()
        if not name:
            return Response(
                {"detail": "Le nom de l'entreprise est obligatoire."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if Company.objects.filter(name__iexact=name).exists():
            return Response(
                {"detail": "Une entreprise avec ce nom existe déjà."},
                status=status.HTTP_409_CONFLICT,
            )

        company = Company.objects.create(name=name, created_by=request.user)
        return Response(
            {
                "id": company.id,
                "name": company.name,
                "created_by": request.user.username,
                "created_at": company.created_at,
                "active_members_count": 0,
            },
            status=status.HTTP_201_CREATED,
        )


class RootUserListView(APIView):
    permission_classes = [IsRootUser]

    def get(self, request):
        users = (
            User.objects.filter(is_root=False)
            .prefetch_related("memberships__company")
            .order_by("-date_joined")
        )
        data = []
        for user in users:
            full_name = f"{user.first_name} {user.last_name}".strip() or user.username
            memberships = [
                {
                    "id": m.id,
                    "company_id": m.company_id,
                    "company_name": m.company.name,
                    "role": m.role,
                    "role_label": m.get_role_display(),
                    "status": m.status,
                }
                for m in user.memberships.all()
            ]
            data.append(
                {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "full_name": full_name,
                    "date_joined": user.date_joined,
                    "memberships": memberships,
                }
            )
        return Response(data)


class RootMembershipListCreateView(APIView):
    permission_classes = [IsRootUser]

    def get(self, request):
        memberships = CompanyMembership.objects.select_related("user", "company").order_by("-updated_at")
        return Response(
            [
                {
                    "id": m.id,
                    "user_id": m.user_id,
                    "username": m.user.username,
                    "email": m.user.email,
                    "company_id": m.company_id,
                    "company_name": m.company.name,
                    "role": m.role,
                    "role_label": m.get_role_display(),
                    "status": m.status,
                    "updated_at": m.updated_at,
                }
                for m in memberships
            ]
        )

    @transaction.atomic
    def post(self, request):
        user_id = request.data.get("user_id")
        company_id = request.data.get("company_id")
        role = (request.data.get("role") or "").strip()
        reason = (request.data.get("reason") or "").strip()

        valid_roles = {choice[0] for choice in CompanyMembership.Role.choices}
        if not user_id or not company_id or role not in valid_roles:
            return Response(
                {"detail": "user_id, company_id et un rôle valide sont requis."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target_user = get_object_or_404(User, pk=user_id, is_root=False)
        company = get_object_or_404(Company, pk=company_id)

        membership = CompanyMembership.objects.filter(user=target_user, company=company).first()
        if membership is None:
            membership = CompanyMembership.objects.create(
                user=target_user,
                company=company,
                role=role,
                status=CompanyMembership.Status.ACTIVE,
            )
            event_type = MembershipAssignmentHistory.EventType.ASSIGNED
            MembershipStatusHistory.objects.create(
                membership=membership,
                old_status="",
                new_status=CompanyMembership.Status.ACTIVE,
                reason=reason or "Affectation initiale par root.",
                changed_by=request.user,
            )
        else:
            old_status = membership.status
            old_role = membership.role
            status_changed = old_status != CompanyMembership.Status.ACTIVE
            role_changed = old_role != role

            membership.role = role
            membership.status = CompanyMembership.Status.ACTIVE
            membership.save(update_fields=["role", "status", "updated_at"])

            if status_changed:
                event_type = MembershipAssignmentHistory.EventType.REACTIVATED
                MembershipStatusHistory.objects.create(
                    membership=membership,
                    old_status=old_status,
                    new_status=CompanyMembership.Status.ACTIVE,
                    reason=reason or "Réactivation par root.",
                    changed_by=request.user,
                )
            elif role_changed:
                event_type = MembershipAssignmentHistory.EventType.ROLE_CHANGED
            else:
                event_type = MembershipAssignmentHistory.EventType.ASSIGNED

        MembershipAssignmentHistory.objects.create(
            membership=membership,
            company=company,
            user=target_user,
            role=role,
            event_type=event_type,
            actor=request.user,
        )

        Notification.objects.create(
            recipient=target_user,
            company=company,
            title=f"Accès actif — {company.name}",
            message=f"Votre rôle {membership.get_role_display()} est actif sur {company.name}.",
        )

        return Response(
            {
                "id": membership.id,
                "user_id": target_user.id,
                "company_id": company.id,
                "company_name": company.name,
                "role": membership.role,
                "role_label": membership.get_role_display(),
                "status": membership.status,
                "event_type": event_type,
            },
            status=status.HTTP_201_CREATED,
        )


class RootMembershipRevokeView(APIView):
    permission_classes = [IsRootUser]

    @transaction.atomic
    def post(self, request, pk):
        reason = (request.data.get("reason") or "Accès révoqué par root.").strip()
        membership = get_object_or_404(
            CompanyMembership.objects.select_related("user", "company"),
            pk=pk,
        )
        old_status = membership.status

        if old_status != CompanyMembership.Status.REVOKED:
            membership.status = CompanyMembership.Status.REVOKED
            membership.save(update_fields=["status", "updated_at"])

            MembershipStatusHistory.objects.create(
                membership=membership,
                old_status=old_status,
                new_status=CompanyMembership.Status.REVOKED,
                reason=reason,
                changed_by=request.user,
            )

        MembershipAssignmentHistory.objects.create(
            membership=membership,
            company=membership.company,
            user=membership.user,
            role=membership.role,
            event_type=MembershipAssignmentHistory.EventType.REVOKED,
            actor=request.user,
        )

        Notification.objects.create(
            recipient=membership.user,
            company=membership.company,
            title=f"Accès révoqué — {membership.company.name}",
            message=f"Votre accès ({membership.get_role_display()}) sur {membership.company.name} est désormais inactif.",
        )

        return Response(
            {
                "id": membership.id,
                "status": membership.status,
                "role": membership.role,
                "company_id": membership.company_id,
                "user_id": membership.user_id,
            }
        )


class RootHistoryListView(APIView):
    permission_classes = [IsRootUser]

    def get(self, request):
        entries = (
            MembershipAssignmentHistory.objects.select_related("company", "user", "actor")
            .order_by("-created_at")[:150]
        )
        return Response(
            [
                {
                    "id": h.id,
                    "company_id": h.company_id,
                    "company_name": h.company.name,
                    "user_id": h.user_id,
                    "username": h.user.username,
                    "email": h.user.email,
                    "role": h.role,
                    "role_label": dict(CompanyMembership.Role.choices).get(h.role, h.role),
                    "event_type": h.event_type,
                    "event_label": h.get_event_type_display(),
                    "actor": h.actor.username if h.actor else "root",
                    "created_at": h.created_at,
                }
                for h in entries
            ]
        )