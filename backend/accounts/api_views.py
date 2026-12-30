from django.contrib.auth import authenticate, login, logout
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from organizations.models import CompanyMembership


class CsrfTokenView(APIView):
    permission_classes = [permissions.AllowAny]

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class SessionLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = (request.data.get("username") or "").strip()
        password = request.data.get("password") or ""

        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response(
                {"detail": "Identifiants invalides.", "code": "invalid_credentials"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        login(request, user)
        return Response(
            {
                "id": user.id,
                "username": user.username,
                "is_root": getattr(user, "is_root", False),
            },
            status=status.HTTP_200_OK,
        )


class SessionLogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response({"detail": "Déconnexion réussie."}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        memberships = (
            CompanyMembership.objects.select_related("company")
            .filter(user=user, status=CompanyMembership.Status.ACTIVE)
            .order_by("company__name")
        )
        companies = [
            {
                "id": m.company.id,
                "name": m.company.name,
                "role": m.role,
                "status": m.status,
            }
            for m in memberships
        ]
        return Response(
            {
                "id": user.id,
                "username": user.username,
                "is_root": getattr(user, "is_root", False),
                "companies": companies,
            },
            status=status.HTTP_200_OK,
        )

