from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from .models import Category, Movement, Product


class CategorySerializer(serializers.ModelSerializer):
    products_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'products_count']
        read_only_fields = ['slug']


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            'id',
            'sku',
            'name',
            'category',
            'category_name',
            'unit_price',
            'stock_quantity',
            'min_stock_threshold',
            'is_low_stock',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at', 'is_low_stock']

    def validate(self, attrs):
        instance = Product(**attrs) if self.instance is None else self._apply_attrs(attrs)
        try:
            instance.full_clean()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict if hasattr(exc, 'message_dict') else exc.messages)
        return attrs

    def _apply_attrs(self, attrs):
        for attr, value in attrs.items():
            setattr(self.instance, attr, value)
        try:
            self.instance.full_clean()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict if hasattr(exc, 'message_dict') else exc.messages)
        return self.instance


class MovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    movement_type_display = serializers.CharField(source='get_movement_type_display', read_only=True)

    class Meta:
        model = Movement
        fields = [
            'id',
            'product',
            'product_name',
            'product_sku',
            'movement_type',
            'movement_type_display',
            'quantity',
            'unit_price',
            'amount',
            'note',
            'created_at',
        ]
        read_only_fields = ['amount', 'created_at']

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('La quantité doit être supérieure à zéro.')
        return value

    def create(self, validated_data):
        try:
            return Movement.objects.create(**validated_data)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict if hasattr(exc, 'message_dict') else exc.messages)