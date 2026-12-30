from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission

from organizations.models import Company, CompanyMembership
from rest_framework.permissions import IsAuthenticated


class IsRoot(IsAuthenticated):
    """Autorise uniquement les utilisateurs marqués is_root."""

    message = "Accès réservé à l'administrateur Root."

    def has_permission(self, request, view):
        return super().has_permission(request, view) and bool(
            getattr(request.user, "is_root", False)
        )


def resolve_company_id(request, view=None):
    raw_id = (
        request.headers.get("X-Company-Id")
        or request.query_params.get("company_id")
        or (view.kwargs.get("company_id") if view and hasattr(view, "kwargs") else None)
    )
    if not raw_id:
        return None
    try:
        return int(raw_id)
    except (TypeError, ValueError):
        raise ValidationError({"detail": "Identifiant d'entreprise invalide."})


def get_active_membership_or_raise(user, company_id):
    if getattr(user, "is_root", False):
        return None

    if not company_id:
        raise PermissionDenied(
            {"detail": "Aucune entreprise active sélectionnée.", "code": "NO_COMPANY"}
        )

    if not Company.objects.filter(pk=company_id).exists():
        raise PermissionDenied(
            {"detail": "Entreprise introuvable.", "code": "COMPANY_NOT_FOUND"}
        )

    membership = CompanyMembership.objects.filter(
        user=user, company_id=company_id
    ).first()
    if membership is None:
        raise PermissionDenied(
            {
                "detail": "Vous n'êtes pas affecté à cette entreprise.",
                "code": "MEMBERSHIP_MISSING",
            }
        )

    if membership.status != CompanyMembership.Status.ACTIVE:
        raise PermissionDenied(
            {
                "detail": "Votre accès à cette entreprise a été révoqué (statut inactif).",
                "code": "MEMBERSHIP_REVOKED",
                "membership_status": membership.status,
            }
        )

    return membership


class HasActiveCompanyMembership(BasePermission):
    """Bloque tout utilisateur non-root sans appartenance ACTIVE sur l'entreprise ciblée."""

    message = "Accès refusé : appartenance inactive ou absente."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if getattr(user, "is_root", False):
            return True

        company_id = resolve_company_id(request, view)
        membership = get_active_membership_or_raise(user, company_id)
        request.active_membership = membership
        return True


class HasCompanyRole(HasActiveCompanyMembership):
    """Vérifie l'appartenance ACTIVE puis restreint l'action aux rôles autorisés."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if getattr(request.user, "is_root", False):
            return True

        allowed_roles = getattr(view, "required_roles", None)
        if not allowed_roles:
            return True

        membership = getattr(request, "active_membership", None)
        if not membership or membership.role not in allowed_roles:
            raise PermissionDenied(
                {
                    "detail": "Votre rôle actif ne permet pas cette action.",
                    "code": "ROLE_FORBIDDEN",
                }
            )
        return True