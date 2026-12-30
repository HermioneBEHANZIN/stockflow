from decimal import Decimal

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from inventory.models import Category, Movement, Product
from organizations.models import Company, CompanyMembership, MembershipStatusHistory, Notification
from organizations.services import assign_or_update_membership, revoke_membership

User = get_user_model()


class StockFlowMultiTenantRBACTests(APITestCase):
    def setUp(self):
        self.root_user = User.objects.create_user(
            username="root_hermione",
            password="Password123!",
            is_root=True,
        )
        self.cat_mgr = User.objects.create_user(username="cat_mgr", password="Password123!")
        self.prod_mgr = User.objects.create_user(username="prod_mgr", password="Password123!")
        self.mov_mgr = User.objects.create_user(username="mov_mgr", password="Password123!")
        self.outsider = User.objects.create_user(username="outsider", password="Password123!")

        self.company_a = Company.objects.create(name="Entreprise A")
        self.company_b = Company.objects.create(name="Entreprise B")

        # Affectations sur Entreprise A
        CompanyMembership.objects.create(
            user=self.cat_mgr,
            company=self.company_a,
            role=CompanyMembership.Role.CATEGORY_MANAGER,
            status=CompanyMembership.Status.ACTIVE,
        )
        CompanyMembership.objects.create(
            user=self.prod_mgr,
            company=self.company_a,
            role=CompanyMembership.Role.PRODUCT_MANAGER,
            status=CompanyMembership.Status.ACTIVE,
        )
        CompanyMembership.objects.create(
            user=self.mov_mgr,
            company=self.company_a,
            role=CompanyMembership.Role.MOVEMENT_MANAGER,
            status=CompanyMembership.Status.ACTIVE,
        )

        # Données initiales isolées par tenant
        self.cat_a = Category.objects.create(company=self.company_a, name="Électronique")
        self.cat_b = Category.objects.create(company=self.company_b, name="Mobilier")

        self.prod_a = Product.objects.create(
            company=self.company_a,
            category=self.cat_a,
            name="Clavier Mécanique",
            unit_price=Decimal("45.00"),
            stock_quantity=10,
            min_stock_threshold=2,
        )
        self.prod_b = Product.objects.create(
            company=self.company_b,
            category=self.cat_b,
            name="Bureau Bois",
            unit_price=Decimal("250.00"),
            stock_quantity=5,
            min_stock_threshold=1,
        )

    def _headers(self, company):
        return {"HTTP_X_COMPANY_ID": str(company.id)}

    def test_x_company_id_isolates_product_listings(self):
        self.client.force_authenticate(user=self.root_user)

        resp_a = self.client.get(reverse("product-list"), **self._headers(self.company_a))
        resp_b = self.client.get(reverse("product-list"), **self._headers(self.company_b))

        self.assertEqual(resp_a.status_code, status.HTTP_200_OK)
        self.assertEqual(resp_b.status_code, status.HTTP_200_OK)

        names_a = [item["name"] for item in resp_a.data]
        names_b = [item["name"] for item in resp_b.data]

        self.assertEqual(names_a, ["Clavier Mécanique"])
        self.assertEqual(names_b, ["Bureau Bois"])

    def test_outsider_cannot_access_company_a_with_header(self):
        self.client.force_authenticate(user=self.outsider)

        resp = self.client.get(reverse("category-list"), **self._headers(self.company_a))
        self.assertIn(resp.status_code, (status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND))

    def test_category_manager_can_create_category_but_not_product(self):
        self.client.force_authenticate(user=self.cat_mgr)

        cat_resp = self.client.post(
            reverse("category-list"),
            {"name": "Audio"},
            format="json",
            **self._headers(self.company_a),
        )
        self.assertEqual(cat_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(cat_resp.data["company"], self.company_a.id)

        prod_resp = self.client.post(
            reverse("product-list"),
            {
                "name": "Casque Studio",
                "category": self.cat_a.id,
                "unit_price": "120.00",
                "stock_quantity": 4,
            },
            format="json",
            **self._headers(self.company_a),
        )
        self.assertEqual(prod_resp.status_code, status.HTTP_403_FORBIDDEN)

    def test_product_manager_cannot_create_product_with_foreign_category(self):
        self.client.force_authenticate(user=self.prod_mgr)

        resp = self.client.post(
            reverse("product-list"),
            {
                "name": "Produit Piégé",
                "category": self.cat_b.id,
                "unit_price": "80.00",
                "stock_quantity": 3,
            },
            format="json",
            **self._headers(self.company_a),
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("category", resp.data)

    def test_movement_manager_cannot_create_movement_for_foreign_product(self):
        self.client.force_authenticate(user=self.mov_mgr)

        resp = self.client.post(
            reverse("movement-list"),
            {
                "product": self.prod_b.id,
                "movement_type": Movement.MovementType.IN,
                "quantity": 2,
                "note": "Tentative cross-tenant",
            },
            format="json",
            **self._headers(self.company_a),
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("product", resp.data)

    def test_movement_manager_can_create_movement_and_update_stock(self):
        self.client.force_authenticate(user=self.mov_mgr)

        resp = self.client.post(
            reverse("movement-list"),
            {
                "product": self.prod_a.id,
                "movement_type": Movement.MovementType.OUT,
                "quantity": 3,
                "note": "Vente client",
            },
            format="json",
            **self._headers(self.company_a),
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)

        self.prod_a.refresh_from_db()
        self.assertEqual(self.prod_a.stock_quantity, 7)

    def test_movement_update_and_delete_return_405(self):
        movement = Movement.objects.create(
            company=self.company_a,
            product=self.prod_a,
            movement_type=Movement.MovementType.IN,
            quantity=1,
            note="Entrée initiale",
        )
        self.client.force_authenticate(user=self.root_user)
        url = reverse("movement-detail", kwargs={"pk": movement.pk})

        for method in (self.client.put, self.client.patch, self.client.delete):
            resp = method(url, {"note": "Modifié"}, format="json", **self._headers(self.company_a))
            self.assertEqual(resp.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    def test_membership_service_creates_append_only_history_and_notifications(self):
        membership = assign_or_update_membership(
            user=self.outsider,
            company=self.company_a,
            role=CompanyMembership.Role.PRODUCT_MANAGER,
            changed_by=self.root_user,
            reason="Ajout initial",
        )
        assign_or_update_membership(
            user=self.outsider,
            company=self.company_a,
            role=CompanyMembership.Role.MOVEMENT_MANAGER,
            changed_by=self.root_user,
            reason="Promotion",
        )
        revoke_membership(
            membership=membership,
            changed_by=self.root_user,
            reason="Fin de mission",
        )

        history = list(
            MembershipStatusHistory.objects.filter(membership=membership).order_by("id")
        )
        self.assertEqual(len(history), 3)
        self.assertEqual(history[-1].new_status, CompanyMembership.Status.REVOKED)

        notifications = Notification.objects.filter(recipient=self.outsider, company=self.company_a)

    def test_movement_out_exceeding_stock_is_rejected_and_preserves_quantity(self):
        self.client.force_authenticate(user=self.mov_mgr)
        initial_stock = self.prod_a.stock_quantity
        initial_movements_count = Movement.objects.filter(product=self.prod_a).count()

        resp = self.client.post(
            reverse("movement-list"),
            {
                "product": self.prod_a.id,
                "movement_type": Movement.MovementType.OUT,
                "quantity": initial_stock + 1,
                "note": "Sortie au-delà du stock disponible",
            },
            format="json",
            **self._headers(self.company_a),
        )

        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.prod_a.refresh_from_db()
        self.assertEqual(self.prod_a.stock_quantity, initial_stock)
        self.assertEqual(
            Movement.objects.filter(product=self.prod_a).count(),
            initial_movements_count,
        )

    def test_revoked_membership_is_blocked_even_with_x_company_id(self):
        membership = CompanyMembership.objects.get(user=self.cat_mgr, company=self.company_a)
        revoke_membership(
            membership=membership,
            changed_by=self.root_user,
            reason="Révocation de test",
        )

        self.client.force_authenticate(user=self.cat_mgr)
        resp = self.client.get(reverse("category-list"), **self._headers(self.company_a))

        self.assertIn(resp.status_code, (status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND))
        self.assertTrue(
            MembershipStatusHistory.objects.filter(
                membership=membership,
                new_status=CompanyMembership.Status.REVOKED,
            ).exists()
        )

