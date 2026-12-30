import html

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import EmailMultiAlternatives
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from organizations.models import CompanyMembership, Notification

User = get_user_model()


def serialize_user_companies(user):
    if getattr(user, "is_root", False):
        return []

    memberships = (
        CompanyMembership.objects.filter(user=user)
        .select_related("company")
        .order_by("company__name")
    )
    return [
        {
            "id": m.id,
            "company_id": m.company_id,
            "company_name": m.company.name,
            "role": m.role,
            "role_label": m.get_role_display(),
            "status": m.status,
            "updated_at": m.updated_at,
        }
        for m in memberships
    ]


def serialize_user_notifications(user):
    qs = (
        Notification.objects.filter(recipient=user)
        .select_related("company")
        .order_by("-created_at")[:20]
    )
    return [
        {
            "id": n.id,
            "company_id": n.company_id,
            "company_name": n.company.name,
            "title": n.title,
            "message": n.message,
            "is_read": n.is_read,
            "created_at": n.created_at,
        }
        for n in qs
    ]


def build_user_payload(user):
    full_name = f"{user.first_name} {user.last_name}".strip() or user.username
    is_root = bool(getattr(user, "is_root", False))
    companies = serialize_user_companies(user)
    active_companies = [c for c in companies if c["status"] == CompanyMembership.Status.ACTIVE]
    notifications = [] if is_root else serialize_user_notifications(user)
    unread_count = sum(1 for n in notifications if not n["is_read"])

    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "full_name": full_name,
        "is_root": is_root,
        "companies": companies,
        "has_active_company": bool(active_companies),
        "notifications": notifications,
        "unread_notifications_count": unread_count,
        "status_message": (
            "Console Root active."
            if is_root
            else (
                "Vous êtes bien connecté à StockFlow. "
                "Votre compte pourra éventuellement être affecté à une entreprise."
                if not companies
                else "Vous êtes bien connecté à StockFlow."
            )
        ),
    }


def _authenticate_identifier(request, identifier, password):
    # 1. Essai direct (username ou email selon le backend)
    user = authenticate(request, username=identifier, password=password)
    if user is not None:
        return user

    # 2. Résolution insensible à la casse par email ou username
    matched_user = (
        User.objects.filter(email__iexact=identifier).first()
        if "@" in identifier
        else User.objects.filter(username__iexact=identifier).first()
    )
    if matched_user is None:
        return None

    for kwargs in (
        {"username": matched_user.username, "password": password},
        {"email": matched_user.email, "password": password},
    ):
        user = authenticate(request, **kwargs)
        if user is not None:
            return user

    return None


def _build_reset_email(user, reset_link: str) -> tuple[str, str, str]:
    display_name = (
        getattr(user, "full_name", None)
        or user.get_full_name()
        or user.username
        or "Utilisateur"
    )
    safe_name = html.escape(display_name)
    safe_link = html.escape(reset_link, quote=True)

    subject = "StockFlow — Réinitialisation de votre mot de passe"

    text_body = (
        f"Bonjour {display_name},\n\n"
        "Une demande de réinitialisation de mot de passe a été effectuée pour votre compte StockFlow.\n"
        "Cliquez ou copiez ce lien dans votre navigateur pour choisir un nouveau mot de passe :\n"
        f"{reset_link}\n\n"
        "Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail.\n"
    )

    html_body = f"""<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:24px;background-color:#FBF8F4;font-family:Arial,Helvetica,sans-serif;color:#1B1116;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border-radius:16px;border:1px solid rgba(27,17,22,0.12);overflow:hidden;">
      <tr>
        <td style="background-color:#C84B31;padding:20px 28px;color:#FBF8F4;">
          <div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;">StockFlow</div>
          <div style="font-size:12px;opacity:0.9;margin-top:4px;">Sécurité du compte</div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;font-size:14px;line-height:1.65;">
          <p style="margin:0 0 12px;">Bonjour <strong>{safe_name}</strong>,</p>
          <p style="margin:0 0 20px;color:rgba(27,17,22,0.8);">
            Nous avons reçu une demande de réinitialisation de mot de passe pour votre compte.
            Cliquez sur le bouton ci-dessous pour définir un nouveau mot de passe :
          </p>
          <p style="margin:0 0 24px;text-align:center;">
            <a href="{safe_link}" style="display:inline-block;background-color:#C84B31;color:#FBF8F4;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">
              Réinitialiser mon mot de passe
            </a>
          </p>
          <p style="margin:0 0 8px;font-size:12px;color:rgba(27,17,22,0.65);">
            Si le bouton ne s&apos;ouvre pas, copiez ce lien dans votre navigateur :
          </p>
          <p style="margin:0 0 20px;font-size:12px;word-break:break-all;background:#FBF8F4;padding:10px 12px;border-radius:8px;color:#C84B31;">
            {safe_link}
          </p>
          <p style="margin:0;font-size:12px;color:rgba(27,17,22,0.6);">
            Si vous n&apos;êtes pas à l&apos;origine de cette demande, vous pouvez ignorer ce message.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>"""

    return subject, text_body, html_body


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(build_user_payload(request.user))


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        identifier = (request.data.get("username") or request.data.get("email") or "").strip()
        password = request.data.get("password") or ""

        if not identifier or not password:
            return Response(
                {"detail": "Identifiant/email et mot de passe requis."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = _authenticate_identifier(request, identifier, password)
        if user is None:
            return Response(
                {"detail": "Identifiants invalides."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user.is_active:
            return Response(
                {"detail": "Ce compte est désactivé."},
                status=status.HTTP_403_FORBIDDEN,
            )

        login(request, user)
        return Response(build_user_payload(user))


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response({"detail": "Déconnecté."})


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        generic_message = (
            "Si un compte correspond à cet e-mail, un lien de réinitialisation "
            "vient d'être envoyé."
        )

        if not email:
            return Response(
                {"detail": "Veuillez saisir une adresse e-mail."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            base_url = getattr(settings, "FRONTEND_URL", "http://localhost:5173").rstrip("/")
            reset_link = f"{base_url}/?uid={uid}&token={token}"

            subject, text_body, html_body = _build_reset_email(user, reset_link)
            msg = EmailMultiAlternatives(
                subject=subject,
                body=text_body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[email],
            )
            msg.attach_alternative(html_body, "text/html")
            msg.send(fail_silently=False)

        return Response({"detail": generic_message}, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uid = (request.data.get("uid") or "").strip()
        token = (request.data.get("token") or "").strip()
        new_password = request.data.get("new_password") or ""

        if not uid or not token or len(new_password) < 8:
            return Response(
                {
                    "detail": (
                        "Paramètres invalides ou mot de passe trop court "
                        "(8 caractères minimum)."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"detail": "Lien de réinitialisation invalide."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"detail": "Lien de réinitialisation invalide ou expiré."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])

        return Response(
            {"detail": "Mot de passe réinitialisé avec succès."},
            status=status.HTTP_200_OK,
        )