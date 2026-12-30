from django.contrib import admin
from django.urls import include, path

from accounts.views_root import (
    RegisterView,
    RootCompanyListCreateView,
    RootHistoryListView,
    RootMembershipListCreateView,
    RootMembershipRevokeView,
    RootUserListView,
)

urlpatterns = [
    path("admin/", admin.site.urls),

    # Auth & auto-inscription (à placer avant include("accounts.urls") si tu as des routes génériques)
    path("api/auth/register/", RegisterView.as_view(), name="auth-register"),
    path("api/auth/", include("accounts.urls")),

    # Console Root (entreprises, utilisateurs inscrits, affectations, révocation, historique)
    path("api/root/companies/", RootCompanyListCreateView.as_view(), name="root-companies"),
    path("api/root/users/", RootUserListView.as_view(), name="root-users"),
    path("api/root/memberships/", RootMembershipListCreateView.as_view(), name="root-memberships"),
    path(
        "api/root/memberships/<int:pk>/revoke/",
        RootMembershipRevokeView.as_view(),
        name="root-membership-revoke",
    ),
    path("api/root/history/", RootHistoryListView.as_view(), name="root-history"),

    # Routes existantes
    path("api/organizations/", include("organizations.urls")),
    path("api/inventory/", include("inventory.urls")),
]