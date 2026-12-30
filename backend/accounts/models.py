import secrets
from datetime import timedelta
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    is_root = models.BooleanField(default=False)

    def __str__(self):
        return self.email or self.username


class UserInvitation(models.Model):
    email = models.EmailField(db_index=True)
    username = models.CharField(max_length=150)
    company = models.ForeignKey(
        "organizations.Company",
        on_delete=models.CASCADE,
        related_name="invitations",
    )
    role = models.CharField(max_length=32)  # CATEGORY_MANAGER | PRODUCT_MANAGER | MOVEMENT_MANAGER
    token_hash = models.CharField(max_length=128, unique=True)
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="sent_invitations",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    @staticmethod
    def generate_raw_token() -> str:
        return secrets.token_urlsafe(32)

    @classmethod
    def default_expiry(cls, hours: int = 48):
        return timezone.now() + timedelta(hours=hours)

    @property
    def is_valid(self) -> bool:
        return self.accepted_at is None and timezone.now() < self.expires_at