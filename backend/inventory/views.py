from django.db import transaction
from django.db.models import Count, F, Sum
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Category, Movement, Product
from .serializers import CategorySerializer, MovementSerializer, ProductSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.annotate(products_count=Count('products')).order_by('name')
    serializer_class = CategorySerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'slug']
    ordering_fields = ['name', 'products_count']


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related('category').all()
    serializer_class = ProductSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'sku', 'category__name']
    ordering_fields = ['name', 'sku', 'unit_price', 'stock_quantity', 'created_at']

    def get_queryset(self):
        qs = super().get_queryset()
        category_id = self.request.query_params.get('category')
        low_stock = self.request.query_params.get('low_stock')

        if category_id:
            qs = qs.filter(category_id=category_id)
        if low_stock in ('true', '1', 'True'):
            qs = qs.filter(stock_quantity__lte=F('min_stock_threshold'))
        return qs

    def perform_create(self, serializer):
        with transaction.atomic():
            initial_stock = serializer.validated_data.get('stock_quantity', 0)
            product = serializer.save(stock_quantity=0)

            if initial_stock > 0:
                Movement.objects.create(
                    product=product,
                    movement_type='IN',
                    quantity=initial_stock,
                    note='Stock initial à la création du produit',
                )

    @action(detail=False, methods=['get'])
    def summary(self, request):
        products = Product.objects.all()
        total_products = products.count()
        low_stock_count = products.filter(stock_quantity__lte=F('min_stock_threshold')).count()
        total_units = products.aggregate(total=Sum('stock_quantity'))['total'] or 0
        total_value = sum(
            (p.unit_price * p.stock_quantity for p in products),
            start=0,
        )
        return Response(
            {
                'total_products': total_products,
                'low_stock_count': low_stock_count,
                'total_units': total_units,
                'total_stock_value': total_value,
            },
            status=status.HTTP_200_OK,
        )


class MovementViewSet(viewsets.ModelViewSet):
    queryset = Movement.objects.select_related('product', 'product__category').all()
    serializer_class = MovementSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['product__name', 'product__sku', 'note']
    ordering_fields = ['created_at', 'quantity', 'amount']

    def get_queryset(self):
        qs = super().get_queryset()
        product_id = self.request.query_params.get('product')
        movement_type = self.request.query_params.get('movement_type')

        if product_id:
            qs = qs.filter(product_id=product_id)
        if movement_type in ('IN', 'OUT'):
            qs = qs.filter(movement_type=movement_type)
        return qs