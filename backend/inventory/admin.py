from django.contrib import admin

from .models import Category, Movement, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "company")
    list_filter = ("company",)
    search_fields = ("name", "slug", "company__name")
    prepopulated_fields = {"slug": ("name",)}
    ordering = ("company__name", "name")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "sku",
        "name",
        "company",
        "category",
        "unit_price",
        "stock_quantity",
        "min_stock_threshold",
        "is_low_stock",
    )
    list_filter = ("company", "category")
    search_fields = ("sku", "name", "company__name", "category__name")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("-created_at",)


@admin.register(Movement)
class MovementAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "movement_type",
        "product",
        "company",
        "quantity",
        "unit_price",
        "amount",
        "created_at",
    )
    list_filter = ("movement_type", "company")
    search_fields = ("product__name", "product__sku", "company__name", "note")
    readonly_fields = ("amount", "created_at")
    ordering = ("-created_at",)
