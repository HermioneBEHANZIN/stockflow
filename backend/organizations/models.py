from django.conf import settings
from django.db import models
from django.utils import timezone


class Company(models.Model):
    name = models.CharField(max_length=150, unique=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_companies",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class CompanyMembership(models.Model):
    class Role(models.TextChoices):
        CATEGORY_MANAGER = "CATEGORY_MANAGER", "Category Manager"
        PRODUCT_MANAGER = "PRODUCT_MANAGER", "Product Manager"
        MOVEMENT_MANAGER = "MOVEMENT_MANAGER", "Movement Manager"

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        REVOKED = "REVOKED", "Revoked"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships")
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=32, choices=Role.choices)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "company"], name="unique_user_company_membership"),
        ]

    def __str__(self):
        return f"{self.user} @ {self.company} ({self.role}, {self.status})"


class MembershipStatusHistory(models.Model):
    membership = models.ForeignKey(CompanyMembership, on_delete=models.CASCADE, related_name="status_history")
    old_status = models.CharField(max_length=16, blank=True)
    new_status = models.CharField(max_length=16)
    reason = models.TextField(blank=True)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="status_changes_made",
    )
    changed_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        ordering = ["-changed_at"]

    def save(self, *args, **kwargs):
        if self.pk:
            raise ValueError("MembershipStatusHistory est append-only : modification interdite.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValueError("MembershipStatusHistory est append-only : suppression interdite.")


class MembershipAssignmentHistory(models.Model):
    class EventType(models.TextChoices):
        ASSIGNED = "ASSIGNED", "Affecté"
        ROLE_CHANGED = "ROLE_CHANGED", "Rôle modifié"
        REACTIVATED = "REACTIVATED", "Réactivé"
        REVOKED = "REVOKED", "Révoqué"

    membership = models.ForeignKey(
        CompanyMembership,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assignment_history",
    )
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="assignment_history")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assignment_history")
    role = models.CharField(max_length=32, choices=CompanyMembership.Role.choices)
    event_type = models.CharField(max_length=20, choices=EventType.choices)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="performed_assignment_events",
    )
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if self.pk:
            raise ValueError("MembershipAssignmentHistory est append-only : modification interdite.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValueError("MembershipAssignmentHistory est append-only : suppression interdite.")


class Notification(models.Model):
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=160)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]