import React, { useState } from 'react';
import StockFlowLogo from '../assets/logo-stockflow.svg';
import { MovementModal } from '../components/MovementModal';
import { NewProductModal } from '../components/NewProductModal';
import { ProductsSection } from '../components/ProductsSection';
import { MovementsSection } from '../components/MovementsSection';

const INITIAL_PRODUCTS = [
    {
        id: 'prd-1',
        categoryId: 'cat-audio',
        sku: 'SF-AUD-101',
        name: 'Casque Studio Référence',
        price: 95000,
        stock: 14,
        minStock: 5,
        supplierId: 'sup-1',
    },
    {
        id: 'prd-2',
        categoryId: 'cat-audio',
        sku: 'SF-AUD-102',
        name: 'Enceinte Sans Fil Compacte',
        price: 58000,
        stock: 4,
        minStock: 5,
        supplierId: 'sup-1',
    },
    {
        id: 'prd-3',
        categoryId: 'cat-furniture',
        sku: 'SF-MOB-201',
        name: 'Fauteuil Ergonomique Tissu',
        price: 165000,
        stock: 7,
        minStock: 3,
        supplierId: 'sup-1',
    },
    {
        id: 'prd-4',
        categoryId: 'cat-furniture',
        sku: 'SF-MOB-202',
        name: 'Table d’Appoint Bois Clair',
        price: 45000,
        stock: 0,
        minStock: 4,
        supplierId: 'sup-1',
    },
    {
        id: 'prd-5',
        categoryId: 'cat-stationery',
        sku: 'SF-PAP-301',
        name: 'Carnet Relié A5',
        price: 6500,
        stock: 32,
        minStock: 10,
        supplierId: 'sup-1',
    },
    {
        id: 'prd-6',
        categoryId: 'cat-gourmet',
        sku: 'SF-CAF-401',
        name: 'Café en Grain Torréfaction Douce',
        price: 12500,
        stock: 19,
        minStock: 6,
        supplierId: 'sup-1',
    },
];

const INITIAL_MOVEMENTS = [
    { id: 1, type: 'Entrée', produit: 'Carnet Relié A5', quantite: '+32', montant: 208000, date: 'Aujourd’hui, 08:20' },
    { id: 2, type: 'Sortie', produit: 'Table d’Appoint Bois Clair', quantite: '-4', montant: 180000, date: 'Hier, 16:45' },
    { id: 3, type: 'Entrée', produit: 'Casque Studio Référence', quantite: '+14', montant: 1330000, date: '25 nov., 11:10' },
    { id: 4, type: 'Sortie', produit: 'Enceinte Sans Fil Compacte', quantite: '-3', montant: 174000, date: '24 nov., 14:30' },
];

const CATEGORY_LABELS = {
    'cat-audio': 'Audio',
    'cat-furniture': 'Mobilier',
    'cat-stationery': 'Papeterie',
    'cat-gourmet': 'Épicerie fine',
};

const HEADER_CONTENT = {
    dashboard: {
        title: 'Tableau de bord',
        subtitle: 'vue globale des stocks, mouvements et montants.',
    },
    produits: {
        title: 'Produits & Montants',
        subtitle: 'consultez, filtrez et valorisez l’ensemble de votre catalogue.',
    },
    mouvements: {
        title: 'Entrées & Sorties',
        subtitle: 'suivez l’historique complet des mouvements de stock et leurs montants.',
    },
};

export const DashboardPage = ({ userName = 'Admin', onLogout }) => {
    const [activeSection, setActiveSection] = useState('dashboard');
    const [produits, setProduits] = useState(INITIAL_PRODUCTS);
    const [mouvements, setMouvements] = useState(INITIAL_MOVEMENTS);
    const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
    const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);

    const handleSaveMovement = ({ type, productId, quantite }) => {
        const produitCible = produits.find((p) => p.id === productId);
        if (!produitCible) return;

        const delta = type === 'Entrée' ? quantite : -quantite;

        setProduits((prev) =>
            prev.map((p) =>
                p.id === productId ? { ...p, stock: p.stock + delta } : p
            )
        );

        const nouveauMouvement = {
            id: Date.now(),
            type,
            produit: produitCible.name,
            quantite: type === 'Entrée' ? `+${quantite}` : `-${quantite}`,
            montant: quantite * produitCible.price,
            date: 'À l’instant',
        };

        setMouvements((prev) => [nouveauMouvement, ...prev]);
    };

    const handleSaveProduct = (nouveauProduit) => {
        setProduits((prev) => [nouveauProduit, ...prev]);

        if (nouveauProduit.stock > 0) {
            setMouvements((prev) => [
                {
                    id: Date.now() + 1,
                    type: 'Entrée',
                    produit: nouveauProduit.name,
                    quantite: `+${nouveauProduit.stock}`,
                    montant: nouveauProduit.stock * nouveauProduit.price,
                    date: 'À l’instant',
                },
                ...prev,
            ]);
        }
    };

    const handleDeleteProduct = (productId) => {
        setProduits((prev) => prev.filter((p) => p.id !== productId));
    };

    const valeurTotaleStock = produits.reduce(
        (total, item) => total + item.stock * item.price,
        0
    );
    const totalEntreesUnites = mouvements
        .filter((m) => m.type === 'Entrée')
        .reduce((acc, m) => acc + Number(m.quantite.replace('+', '')), 0);
    const totalSortiesUnites = mouvements
        .filter((m) => m.type === 'Sortie')
        .reduce((acc, m) => acc + Math.abs(Number(m.quantite)), 0);
    const alertesStockFaible = produits.filter((p) => p.stock <= p.minStock).length;

    const formatMontant = (montant) => `${montant.toLocaleString('fr-FR')} FCFA`;

    const getStatutProduit = (produit) => {
        if (produit.stock === 0) {
            return {
                label: 'Rupture',
                className: 'bg-[#1B1116] text-[#FBF8F4]',
            };
        }
        if (produit.stock <= produit.minStock) {
            return {
                label: 'Stock faible',
                className: 'bg-[#C84B31]/15 text-[#C84B31]',
            };
        }
        return {
            label: 'En stock',
            className: 'bg-emerald-100 text-emerald-800',
        };
    };

    const currentHeader = HEADER_CONTENT[activeSection] || HEADER_CONTENT.dashboard;

    return (
        <div className="min-h-screen w-full flex bg-[#FBF8F4] text-[#1B1116]">

            {/* --- SIDEBAR GAUCHE (Bordeaux nuit) --- */}
            <aside className="w-64 shrink-0 bg-[#1B1116] text-[#FBF8F4] flex flex-col justify-between p-6">
                <div>
                    <div className="flex items-center gap-3 pb-6 border-b border-[#FBF8F4]/10">
                        <img src={StockFlowLogo} alt="Logo StockFlow" className="h-9 w-9" />
                        <div>
                            <span className="text-lg font-bold tracking-wide block leading-tight">StockFlow</span>
                            <span className="text-xs text-[#FBF8F4]/60">Gestion de stock</span>
                        </div>
                    </div>

                    <nav className="mt-6 flex flex-col gap-1.5 text-sm">
                        <button
                            type="button"
                            onClick={() => setActiveSection('dashboard')}
                            className={`text-left px-4 py-2.5 rounded-lg font-medium transition cursor-pointer ${
                                activeSection === 'dashboard'
                                    ? 'bg-[#C84B31] text-[#FBF8F4]'
                                    : 'text-[#FBF8F4]/75 hover:bg-[#FBF8F4]/10 hover:text-[#FBF8F4]'
                            }`}
                        >
                            Tableau de bord
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSection('produits')}
                            className={`text-left px-4 py-2.5 rounded-lg font-medium transition cursor-pointer ${
                                activeSection === 'produits'
                                    ? 'bg-[#C84B31] text-[#FBF8F4]'
                                    : 'text-[#FBF8F4]/75 hover:bg-[#FBF8F4]/10 hover:text-[#FBF8F4]'
                            }`}
                        >
                            Produits & Montants
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSection('mouvements')}
                            className={`text-left px-4 py-2.5 rounded-lg font-medium transition cursor-pointer ${
                                activeSection === 'mouvements'
                                    ? 'bg-[#C84B31] text-[#FBF8F4]'
                                    : 'text-[#FBF8F4]/75 hover:bg-[#FBF8F4]/10 hover:text-[#FBF8F4]'
                            }`}
                        >
                            Entrées & Sorties
                        </button>
                    </nav>
                </div>

                <div className="pt-6 border-t border-[#FBF8F4]/10 flex flex-col gap-3">
                    <div className="px-2">
                        <p className="text-xs text-[#FBF8F4]/60">Connecté en tant que</p>
                        <p className="text-sm font-semibold truncate">{userName}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onLogout}
                        className="w-full py-2 px-4 rounded-lg border border-[#FBF8F4]/20 text-sm text-[#FBF8F4]/85 hover:bg-[#FBF8F4]/10 transition cursor-pointer"
                    >
                        Se déconnecter
                    </button>
                </div>
            </aside>

            {/* --- CONTENU PRINCIPAL --- */}
            <main className="flex-1 p-6 md:p-8 overflow-y-auto">

                <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#1B1116]/10">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold tracking-wide">
                            {currentHeader.title}
                        </h1>
                        <p className="text-sm text-[#1B1116]/65 mt-1">
                            Bonjour <span className="font-semibold text-[#1B1116]">{userName}</span> — {currentHeader.subtitle}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setIsMovementModalOpen(true)}
                            className="px-4 py-2 rounded-lg bg-white border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#1B1116]/5 transition cursor-pointer"
                        >
                            + Entrée / Sortie
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsNewProductModalOpen(true)}
                            className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:bg-[#b03e27] transition cursor-pointer"
                        >
                            + Nouveau produit
                        </button>
                    </div>
                </header>

                {activeSection === 'produits' && (
                    <ProductsSection
                        produits={produits}
                        categoryLabels={CATEGORY_LABELS}
                        formatMontant={formatMontant}
                        getStatutProduit={getStatutProduit}
                        onOpenNewProduct={() => setIsNewProductModalOpen(true)}
                        onOpenMovement={() => setIsMovementModalOpen(true)}
                        onDeleteProduct={handleDeleteProduct}
                    />
                )}

                {activeSection === 'mouvements' && (
                    <MovementsSection
                        mouvements={mouvements}
                        formatMontant={formatMontant}
                        onOpenMovement={() => setIsMovementModalOpen(true)}
                    />
                )}

                {activeSection === 'dashboard' && (
                    <>
                        {/* 1. Cartes statistiques & montants */}
                        <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                            <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                                <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">Valeur totale du stock</p>
                                <p className="text-2xl font-bold mt-2 text-[#1B1116]">{formatMontant(valeurTotaleStock)}</p>
                                <p className="text-xs text-[#1B1116]/60 mt-1">{produits.length} références actives</p>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                                <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">Entrées récentes</p>
                                <p className="text-2xl font-bold mt-2 text-emerald-700">+{totalEntreesUnites} unités</p>
                                <p className="text-xs text-[#1B1116]/60 mt-1">Réapprovisionnements enregistrés</p>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                                <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">Sorties récentes</p>
                                <p className="text-2xl font-bold mt-2 text-[#C84B31]">-{totalSortiesUnites} unités</p>
                                <p className="text-xs text-[#1B1116]/60 mt-1">Ventes & retraits de stock</p>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-[#C84B31]/30 shadow-sm">
                                <p className="text-xs uppercase tracking-wider text-[#C84B31] font-semibold">Alertes stock faible</p>
                                <p className="text-2xl font-bold mt-2 text-[#C84B31]">{alertesStockFaible}</p>
                                <p className="text-xs text-[#1B1116]/60 mt-1">Produits sous le seuil minimal</p>
                            </div>
                        </section>

                        {/* 2. Grille : Entrées & Sorties + État du stock & montants */}
                        <section className="mt-6 grid grid-cols-1 xl:grid-cols-3 gap-6">

                            {/* Colonne gauche (1/3) : Entrées & Sorties */}
                            <div className="bg-white rounded-2xl border border-[#1B1116]/10 shadow-sm overflow-hidden">
                                <div className="p-5 border-b border-[#1B1116]/10 flex items-center justify-between">
                                    <h2 className="font-bold text-base">Entrées & Sorties</h2>
                                    <button
                                        type="button"
                                        onClick={() => setActiveSection('mouvements')}
                                        className="text-xs font-semibold text-[#C84B31] hover:underline cursor-pointer"
                                    >
                                        Voir tout
                                    </button>
                                </div>

                                <ul className="divide-y divide-[#1B1116]/10">
                                    {mouvements.slice(0, 5).map((mvt) => {
                                        const estEntree = mvt.type === 'Entrée';
                                        return (
                                            <li key={mvt.id} className="p-4 flex items-center justify-between gap-3">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                                                                estEntree
                                                                    ? 'bg-emerald-100 text-emerald-800'
                                                                    : 'bg-[#C84B31]/15 text-[#C84B31]'
                                                            }`}
                                                        >
                                                            {mvt.type}
                                                        </span>
                                                        <span className="text-sm font-semibold">{mvt.produit}</span>
                                                    </div>
                                                    <p className="text-xs text-[#1B1116]/60 mt-1">{mvt.date}</p>
                                                </div>

                                                <div className="text-right shrink-0">
                                                    <p className={`text-sm font-bold ${estEntree ? 'text-emerald-700' : 'text-[#C84B31]'}`}>
                                                        {mvt.quantite}
                                                    </p>
                                                    <p className="text-xs text-[#1B1116]/70 mt-0.5">{formatMontant(mvt.montant)}</p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>

                            {/* Colonne droite (2/3) : État du stock & montants */}
                            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#1B1116]/10 shadow-sm overflow-hidden">
                                <div className="p-5 border-b border-[#1B1116]/10 flex items-center justify-between">
                                    <h2 className="font-bold text-base">État du stock & montants</h2>
                                    <button
                                        type="button"
                                        onClick={() => setActiveSection('produits')}
                                        className="text-xs font-semibold text-[#C84B31] hover:underline cursor-pointer"
                                    >
                                        Gérer le catalogue ({produits.length})
                                    </button>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-[#1B1116]/5 text-xs uppercase tracking-wider text-[#1B1116]/70">
                                                <th className="py-3 px-5 font-semibold">Produit</th>
                                                <th className="py-3 px-5 font-semibold">Stock</th>
                                                <th className="py-3 px-5 font-semibold">Prix unit.</th>
                                                <th className="py-3 px-5 font-semibold">Montant</th>
                                                <th className="py-3 px-5 font-semibold">État</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#1B1116]/10 text-sm">
                                            {produits.map((p) => {
                                                const statut = getStatutProduit(p);
                                                const montantProduit = p.stock * p.price;
                                                return (
                                                    <tr key={p.id} className="hover:bg-[#FBF8F4]/70 transition">
                                                        <td className="py-3.5 px-5">
                                                            <p className="font-semibold">{p.name}</p>
                                                            <p className="text-xs text-[#1B1116]/60">
                                                                {CATEGORY_LABELS[p.categoryId] || p.categoryId} · {p.sku}
                                                            </p>
                                                        </td>
                                                        <td className="py-3.5 px-5 font-semibold">
                                                            {p.stock} <span className="text-xs font-normal text-[#1B1116]/55">(min. {p.minStock})</span>
                                                        </td>
                                                        <td className="py-3.5 px-5 text-[#1B1116]/80">{formatMontant(p.price)}</td>
                                                        <td className="py-3.5 px-5 font-bold">{formatMontant(montantProduit)}</td>
                                                        <td className="py-3.5 px-5">
                                                            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${statut.className}`}>
                                                                {statut.label}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                        </section>
                    </>
                )}
            </main>

            {/* --- MODALES --- */}
            <MovementModal
                isOpen={isMovementModalOpen}
                onClose={() => setIsMovementModalOpen(false)}
                produits={produits}
                onSaveMovement={handleSaveMovement}
            />

            <NewProductModal
                isOpen={isNewProductModalOpen}
                onClose={() => setIsNewProductModalOpen(false)}
                onSaveProduct={handleSaveProduct}
            />
        </div>
    );
};