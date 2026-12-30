from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.utils.text import slugify


class Category(models.Model):
    company = models.ForeignKey(
        'organizations.Company',
        on_delete=models.CASCADE,
        related_name='categories',
        default=1,
    )
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, blank=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Categories'
        constraints = [
            models.UniqueConstraint(fields=['company', 'name'], name='unique_category_name_per_company'),
            models.UniqueConstraint(fields=['company', 'slug'], name='unique_category_slug_per_company'),
        ]

    def _generate_slug(self):
        base_slug = slugify(self.name) or 'categorie'
        slug = base_slug
        counter = 1
        while Category.objects.filter(company=self.company, slug=slug).exclude(pk=self.pk).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1
        return slug

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._generate_slug()
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.company.name})"


class Product(models.Model):
    company = models.ForeignKey(
        'organizations.Company',
        on_delete=models.CASCADE,
        related_name='products',
        default=1,
    )
    sku = models.CharField(max_length=40, blank=True)
    name = models.CharField(max_length=180)
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name='products',
    )
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    stock_quantity = models.IntegerField(default=0)
    min_stock_threshold = models.IntegerField(default=5)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['company', 'sku'], name='unique_product_sku_per_company'),
        ]

    def clean(self):
        errors = {}
        if self.company_id and self.category_id and self.category.company_id != self.company_id:
            errors['category'] = 'La catégorie doit appartenir à la même entreprise que le produit.'
        if self.unit_price is not None and self.unit_price < 0:
            errors['unit_price'] = 'Le prix unitaire ne peut pas être négatif.'
        if self.stock_quantity < 0:
            errors['stock_quantity'] = 'La quantité en stock ne peut pas être négative.'
        if self.min_stock_threshold < 0:
            errors['min_stock_threshold'] = 'Le seuil minimal ne peut pas être négatif.'
        if errors:
            raise ValidationError(errors)

    def _generate_sku(self):
        prefix = (self.category.slug[:3] if self.category and self.category.slug else 'PRD').upper()
        prefix = ''.join(ch for ch in prefix if ch.isalnum()) or 'PRD'
        last_id = Product.objects.filter(company=self.company).order_by('-id').values_list('id', flat=True).first() or 0
        next_num = last_id + 1
        while True:
            candidate = f"{prefix}-{next_num:04d}"
            if not Product.objects.filter(company=self.company, sku=candidate).exclude(pk=self.pk).exists():
                return candidate
            next_num += 1

    def save(self, *args, **kwargs):
        if not self.company_id and self.category_id:
            self.company = self.category.company
        if not self.sku:
            self.sku = self._generate_sku()
        self.full_clean()
        super().save(*args, **kwargs)

    @property
    def is_low_stock(self):
        return self.stock_quantity <= self.min_stock_threshold

    def __str__(self):
        return f"{self.sku} - {self.name}"


class Movement(models.Model):
    class MovementType(models.TextChoices):
        IN = 'IN', 'Entrée'
        OUT = 'OUT', 'Sortie'

    company = models.ForeignKey(
        'organizations.Company',
        on_delete=models.CASCADE,
        related_name='movements',
        default=1,
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='movements',
    )
    movement_type = models.CharField(max_length=3, choices=MovementType.choices)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, blank=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2, editable=False)
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def clean(self):
        if self.company_id and self.product_id and self.product.company_id != self.company_id:
            raise ValidationError({'product': 'Le produit doit appartenir à la même entreprise que le mouvement.'})

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        with transaction.atomic():
            product = Product.objects.select_for_update().select_related('company').get(pk=self.product_id)
            if not self.company_id:
                self.company = product.company
            self.full_clean()

            if self.unit_price is None or self.unit_price == '':
                self.unit_price = product.unit_price

            if self.quantity <= 0:
                raise ValidationError({'quantity': 'La quantité doit être supérieure à zéro.'})

            if is_new:
                if self.movement_type == self.MovementType.OUT and product.stock_quantity < self.quantity:
                    raise ValidationError({
                        'quantity': f'Stock insuffisant ({product.stock_quantity} disponible(s)).'
                    })

                if self.movement_type == self.MovementType.IN:
                    product.stock_quantity += self.quantity
                elif self.movement_type == self.MovementType.OUT:
                    product.stock_quantity -= self.quantity

                product.save(update_fields=['stock_quantity', 'updated_at'])

            self.amount = Decimal(self.quantity) * Decimal(self.unit_price)
            super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.get_movement_type_display()} ({self.quantity}) - {self.product.name}"
