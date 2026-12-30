from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import mixins, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.exceptions import ValidationError as DRFValidationError

from organizations.permissions import get_active_membership_or_raise, resolve_company_id

from .models import Category, Movement, Product
from .permissions import (
    CategoryPermission,
    MovementPermission,
    ProductPermission,
)
from .serializers import CategorySerializer, MovementSerializer, ProductSerializer


class TenantScopedMixin:
    def get_tenant_company_id(self):
        return resolve_company_id(self.request, self)

    def _scope_queryset(self, queryset):
        user = self.request.user
        company_id = self.get_tenant_company_id()

        if getattr(user, "is_root", False):
            if company_id is not None:
                return queryset.filter(company_id=company_id)
            return queryset

        # Non-root : exige une entreprise valide et une appartenance ACTIVE
        if company_id is None:
            raise PermissionDenied(
                {"detail": "Précisez X-Company-Id pour accéder aux données.", "code": "NO_COMPANY"}
            )
        get_active_membership_or_raise(user, company_id)
        return queryset.filter(company_id=company_id)

    def perform_create(self, serializer):
        company_id = self.get_tenant_company_id()
        if company_id is None:
            raise DRFValidationError({"company": "Précisez X-Company-Id pour créer une ressource."})
        if not getattr(self.request.user, "is_root", False):
            get_active_membership_or_raise(self.request.user, company_id)
        try:
            serializer.save(company_id=company_id)
        except DjangoValidationError as exc:
            raise DRFValidationError(
                exc.message_dict if hasattr(exc, "message_dict") else exc.messages
            )

    def perform_update(self, serializer):
        company_id = self.get_tenant_company_id()
        if not getattr(self.request.user, "is_root", False):
            get_active_membership_or_raise(self.request.user, company_id)
        try:
            serializer.save()
        except DjangoValidationError as exc:
            raise DRFValidationError(
                exc.message_dict if hasattr(exc, "message_dict") else exc.messages
            )


class TenantScopedViewSet(TenantScopedMixin, viewsets.ModelViewSet):
    pass


class CategoryViewSet(TenantScopedViewSet):
    serializer_class = CategorySerializer
    permission_classes = [CategoryPermission]

    def get_queryset(self):
        return self._scope_queryset(Category.objects.select_related("company"))


class ProductViewSet(TenantScopedViewSet):
    serializer_class = ProductSerializer
    permission_classes = [ProductPermission]

    def get_queryset(self):
        return self._scope_queryset(Product.objects.select_related("company", "category"))


class MovementViewSet(
    TenantScopedMixin,
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = MovementSerializer
    permission_classes = [MovementPermission]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        return self._scope_queryset(Movement.objects.select_related("company", "product"))