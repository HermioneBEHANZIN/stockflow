from rest_framework import serializers

from .models import Category, Movement, Product
from .permissions import resolve_company_id


class TenantForeignKeyMixin:
    def _get_resolved_company_id(self):
        request = self.context.get("request")
        view = self.context.get("view")
        if request is None:
            return None
        return resolve_company_id(request, view)


class CategorySerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)

    class Meta:
        model = Category
        fields = ["id", "company", "company_name", "name", "slug"]
        read_only_fields = ["id", "company", "company_name", "slug"]


class ProductSerializer(TenantForeignKeyMixin, serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "company",
            "company_name",
            "sku",
            "name",
            "category",
            "category_name",
            "unit_price",
            "stock_quantity",
            "min_stock_threshold",
            "is_low_stock",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "company", "company_name", "sku", "created_at", "updated_at"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        company_id = self._get_resolved_company_id()
        if company_id is not None:
            self.fields["category"].queryset = Category.objects.filter(company_id=company_id)
        elif self.instance is not None:
            self.fields["category"].queryset = Category.objects.filter(company_id=self.instance.company_id)
        else:
            self.fields["category"].queryset = Category.objects.none()

    def validate_category(self, category):
        company_id = self._get_resolved_company_id()
        if self.instance is not None and company_id is None:
            company_id = self.instance.company_id
        if company_id is not None and category.company_id != company_id:
            raise serializers.ValidationError("Cette catégorie n'appartient pas à l'entreprise active.")
        return category


class MovementSerializer(TenantForeignKeyMixin, serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = Movement
        fields = [
            "id",
            "company",
            "company_name",
            "product",
            "product_name",
            "movement_type",
            "quantity",
            "unit_price",
            "amount",
            "note",
            "created_at",
        ]
        read_only_fields = ["id", "company", "company_name", "amount", "created_at"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        company_id = self._get_resolved_company_id()
        if company_id is not None:
            self.fields["product"].queryset = Product.objects.filter(company_id=company_id)
        elif self.instance is not None:
            self.fields["product"].queryset = Product.objects.filter(company_id=self.instance.company_id)
        else:
            self.fields["product"].queryset = Product.objects.none()

    def validate_product(self, product):
        company_id = self._get_resolved_company_id()
        if company_id is not None and product.company_id != company_id:
            raise serializers.ValidationError("Ce produit n'appartient pas à l'entreprise active.")
        return product
