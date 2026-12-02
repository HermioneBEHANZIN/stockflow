from django.core.management.base import BaseCommand
from inventory.models import Category


DEFAULT_CATEGORIES = [
    'Électronique',
    'Informatique',
    'Bureau & Fournitures',
    'Accessoires',
    'Réseaux & Connectique',
]


class Command(BaseCommand):
    help = 'Initialise les catégories par défaut pour StockFlow'

    def handle(self, *args, **options):
        created_count = 0
        for name in DEFAULT_CATEGORIES:
            _, created = Category.objects.get_or_create(name=name)
            if created:
                created_count += 1
        self.stdout.write(
            self.style.SUCCESS(f'Seed terminé : {created_count} nouvelle(s) catégorie(s) ajoutée(s).')
        )