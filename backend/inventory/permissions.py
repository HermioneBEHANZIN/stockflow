from rest_framework import permissions
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from config.exceptions import TenantConflictError
from organizations.models import CompanyMembership


def resolve_company_id(request, view=None):
    user = getattr(request, "user", None)
    if not user or not user.is_authenticated:
        return None

    raw_header = request.headers.get("X-Company-Id")

    # 1. En-tête explicitement fourni : validation stricte
    if raw_header is not None and str(raw_header).strip() != "":
        try:
            company_id = int(str(raw_header).strip())
        except (TypeError, ValueError) as exc:
            raise ValidationError({"X-Company-Id": "Identifiant d'entreprise invalide."}) from exc

        if getattr(user, "is_root", False):
            return company_id

        membership = CompanyMembership.objects.filter(
            user=user,
            company_id=company_id,
        ).first()
        if membership is None:
            raise PermissionDenied(
                {"detail": "Accès refusé ou inexistant pour cette entreprise.", "code": "NO_ACCESS"}
            )
        if membership.status != CompanyMembership.Status.ACTIVE:
            raise PermissionDenied(
                {
                    "detail": "Votre accès à cette entreprise a été révoqué (statut inactif).",
                    "code": "MEMBERSHIP_REVOKED",
                }
            )
        return company_id

    # 2. Pas d'en-tête : root doit cibler explicitement une société
    if getattr(user, "is_root", False):
        raise TenantConflictError(
            "L'en-tête X-Company-Id est requis pour sélectionner l'entreprise active."
        )

    # 3. Membre non-root : 1 société -> ok, >= 2 sociétés -> 409, 0 -> 403/404
    active_company_ids = list(
        CompanyMembership.objects.filter(
            user=user,
            status=CompanyMembership.Status.ACTIVE,
        )
        .values_list("company_id", flat=True)
        .distinct()
    )

    if len(active_company_ids) == 1:
        return active_company_ids[0]

    if len(active_company_ids) > 1:
        raise TenantConflictError(
            "Plusieurs entreprises actives sont associées à ce compte. Précisez X-Company-Id."
        )

    raise NotFound("Aucune appartenance d'entreprise active trouvée.")


class BaseTenantRolePermission(permissions.BasePermission):
    allowed_roles: set[str] = set()

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        if getattr(user, "is_root", False):
            return True

        company_id = resolve_company_id(request, view)
        if company_id is None:
            return False

        if request.method in permissions.SAFE_METHODS:
            return CompanyMembership.objects.filter(
                user=user,
                company_id=company_id,
                status=CompanyMembership.Status.ACTIVE,
            ).exists()

        return CompanyMembership.objects.filter(
            user=user,
            company_id=company_id,
            status=CompanyMembership.Status.ACTIVE,
            role__in=self.allowed_roles,
        ).exists()


class CategoryPermission(BaseTenantRolePermission):
    allowed_roles = {CompanyMembership.Role.CATEGORY_MANAGER}


class ProductPermission(BaseTenantRolePermission):
    allowed_roles = {CompanyMembership.Role.PRODUCT_MANAGER}


class MovementPermission(BaseTenantRolePermission):
    allowed_roles = {CompanyMembership.Role.MOVEMENT_MANAGER}