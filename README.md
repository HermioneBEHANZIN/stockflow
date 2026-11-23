# StockFlow

Application web moderne de gestion de stock permettant de suivre un catalogue de produits, d'enregistrer les mouvements d'entrée/sortie en temps réel et de visualiser les alertes de seuil critique.

---

## Fonctionnalités principales

- **Authentification sécurisée** : connexion par jetons JWT et protection des routes.
- **Gestion des catégories et produits** : création, modification, recherche par nom ou SKU, filtrage par statut (*En stock*, *Stock bas*, *Rupture*).
- **Mouvements de stock** : enregistrement des entrées, sorties (avec contrôle anti-stock négatif) et ajustements d'inventaire.
- **Historique complet** : journal chronologique et filtrable de toutes les opérations.
- **Tableau de bord (Dashboard)** : indicateurs clés (KPIs), valeur totale du stock, alertes de réapprovisionnement et derniers mouvements.

---

## Stack technique

- **Frontend** : React (Vite), React Router, Tailwind CSS, Axios
- **Backend** : Python, Django, Django REST Framework (DRF), SimpleJWT
- **Base de données** : SQLite (développement) / PostgreSQL (production)

---

## Structure du projet

```text
stockflow/
├── backend/    # API REST Django & logique métier
├── frontend/   # Interface utilisateur React
├── docs/       # Cahier des charges et documentation du projet
├── .gitignore
└── README.md