from django.db import transaction

from .models import CompanyMembership, MembershipStatusHistory, Notification


@transaction.atomic
def assign_or_update_membership(*, user, company, role, changed_by, reason=""):
    membership = (
        CompanyMembership.objects.select_for_update()
        .filter(user=user, company=company)
        .first()
    )

    if membership is None:
        membership = CompanyMembership.objects.create(
            user=user,
            company=company,
            role=role,
            status=CompanyMembership.Status.ACTIVE,
        )
        MembershipStatusHistory.objects.create(
            membership=membership,
            old_status="",
            new_status=CompanyMembership.Status.ACTIVE,
            reason=reason or f"Affectation initiale ({role})",
            changed_by=changed_by,
        )
        Notification.objects.create(
            recipient=user,
            company=company,
            title=f"Affectation à {company.name}",
            message=f"Vous avez été affecté à {company.name} avec le rôle {role}.",
        )
        return membership

    old_status = membership.status
    old_role = membership.role
    status_changed = old_status != CompanyMembership.Status.ACTIVE
    role_changed = old_role != role

    if not status_changed and not role_changed:
        return membership

    membership.role = role
    membership.status = CompanyMembership.Status.ACTIVE
    membership.save(update_fields=["role", "status", "updated_at"])

    if status_changed or role_changed:
        audit_reason = reason
        if role_changed and not audit_reason:
            audit_reason = f"Changement de rôle : {old_role} -> {role}"

        MembershipStatusHistory.objects.create(
            membership=membership,
            old_status=old_status,
            new_status=CompanyMembership.Status.ACTIVE,
            reason=audit_reason,
            changed_by=changed_by,
        )
        Notification.objects.create(
            recipient=user,
            company=company,
            title=f"Mise à jour de votre accès — {company.name}",
            message=f"Votre accès à {company.name} est désormais actif avec le rôle {role}.",
        )

    return membership


@transaction.atomic
def revoke_membership(*, membership, changed_by, reason=""):
    locked = (
        CompanyMembership.objects.select_for_update()
        .select_related("user", "company")
        .get(pk=membership.pk)
    )

    if locked.status == CompanyMembership.Status.REVOKED:
        return locked

    old_status = locked.status
    locked.status = CompanyMembership.Status.REVOKED
    locked.save(update_fields=["status", "updated_at"])

    MembershipStatusHistory.objects.create(
        membership=locked,
        old_status=old_status,
        new_status=CompanyMembership.Status.REVOKED,
        reason=reason,
        changed_by=changed_by,
    )

    Notification.objects.create(
        recipient=locked.user,
        company=locked.company,
        title=f"Accès révoqué — {locked.company.name}",
        message=f"Votre accès à {locked.company.name} a été révoqué.",
    )

    return locked