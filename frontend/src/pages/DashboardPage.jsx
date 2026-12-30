import React, { useState, useEffect, useCallback } from 'react';
import StockFlowLogo from '../assets/logo-stockflow.svg';
import { MovementModal } from '../components/MovementModal';
import { NewProductModal } from '../components/NewProductModal';
import { ProductsSection } from '../components/ProductsSection';
import { MovementsSection } from '../components/MovementsSection';
import { api, getActiveCompanyId } from '../services/api';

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

function formatDateCourte(isoString) {
    if (!isoString) return 'À l’instant';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return 'À l’instant';
    return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function extractApiErrorMessage(err, fallback) {
    const data = err?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (data.detail) return data.detail;
    if (typeof data === 'object') {
        const firstKey = Object.keys(data)[0];
        if (firstKey) {
            const val = data[firstKey];
            if (Array.isArray(val)) return `${firstKey} : ${val[0]}`;
            if (typeof val === 'string') return `${firstKey} : ${val}`;
        }
    }
    return fallback;
}

function mapProductFromApi(raw) {
    return {
        id: raw.id,
        categoryId: raw.category,
        categoryName: raw.category_name || 'Non catégorisé',
        sku: raw.sku,
        name: raw.name,
        price: Number(raw.unit_price) || 0,
        stock: Number(raw.stock_quantity) || 0,
        minStock: Number(raw.min_stock_threshold) ?? 5,
        isLowStock: Boolean(raw.is_low_stock),
    };
}

function mapMovementFromApi(raw) {
    const isEntree = raw.movement_type === 'IN';
    const qty = Number(raw.quantity) || 0;
    return {
        id: raw.id,
        type: isEntree ? 'Entrée' : 'Sortie',
        movementType: raw.movement_type,
        produit: raw.product_name || `Produit #${raw.product}`,
        productId: raw.product,
        quantite: isEntree ? `+${qty}` : `-${qty}`,
        montant: Number(raw.amount) || 0,
        note: raw.note || '',
        date: formatDateCourte(raw.created_at),
    };
}

export const DashboardPage = ({
    userName = 'Admin',
    companyId = null,
    companyName = '',
    isRoot = false,
    onSwitchCompany,
    onLogout,
}) => {
    const effectiveCompanyId = companyId ?? getActiveCompanyId();

    const [activeSection, setActiveSection] = useState('dashboard');
    const [categories, setCategories] = useState([]);
    const [produits, setProduits] = useState([]);
    const [mouvements, setMouvements] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState(null);

    const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
    const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);

    const loadAllData = useCallback(async ({ showLoader = false } = {}) => {
        if (!effectiveCompanyId) {
            setCategories([]);
            setProduits([]);
            setMouvements([]);
            setSummary(null);
            setLoading(false);
            return;
        }

        if (showLoader) setLoading(true);
        setErrorMessage(null);

        try {
            const [rawCats, rawProds, rawMovs, rawSummary] = await Promise.all([
                api.getCategories(),
                api.getProducts(),
                api.getMovements(),
                api.getSummary(),
            ]);

            const catList = Array.isArray(rawCats) ? rawCats : rawCats?.results || [];
            const prdList = Array.isArray(rawProds) ? rawProds : rawProds?.results || [];
            const movList = Array.isArray(rawMovs) ? rawMovs : rawMovs?.results || [];

            setCategories(catList);
            setProduits(prdList.map(mapProductFromApi));
            setMouvements(movList.map(mapMovementFromApi));
            setSummary(rawSummary);
        } catch (err) {
            setCategories([]);
            setProduits([]);
            setMouvements([]);
            setSummary(null);

            if (err?.status === 409 && err?.code === 'tenant_conflict') {
                setErrorMessage('Conflit d’entreprise détecté. Sélectionnez une société active.');
            } else if (err?.status === 403 && err?.code !== 'not_authenticated') {
                setErrorMessage(
                    extractApiErrorMessage(err, 'Accès refusé pour cette entreprise ou ce rôle.')
                );
            } else if (err?.status !== 403) {
                setErrorMessage(
                    extractApiErrorMessage(
                        err,
                        'Impossible de charger les données depuis Django (vérifiez que le serveur tourne sur http://127.0.0.1:8000).'
                    )
                );
            }
        } finally {
            if (showLoader) setLoading(false);
        }
    }, [effectiveCompanyId]);

    useEffect(() => {
        loadAllData({ showLoader: true });
    }, [loadAllData]);

    const categoryLabels = categories.reduce((acc, cat) => {
        acc[cat.id] = cat.name;
        return acc;
    }, {});

    const handleSaveMovement = async ({ type, productId, quantite, note }) => {
        setErrorMessage(null);
        const movementType = type === 'Entrée' || type === 'IN' ? 'IN' : 'OUT';
        const parsedQty = Math.max(1, Math.floor(Number(quantite) || 0));

        try {
            await api.createMovement({
                product: Number(productId),
                movement_type: movementType,
                quantity: parsedQty,
                note: note || (movementType === 'IN' ? 'Entrée de stock' : 'Sortie de stock'),
            });
            await loadAllData();
            return true;
        } catch (err) {
            const msg = extractApiErrorMessage(err, 'Erreur lors de l’enregistrement du mouvement.');
            setErrorMessage(msg);
            throw err;
        }
    };

    const handleSaveProduct = async (nouveauProduit) => {
        setErrorMessage(null);

        let resolvedCategoryId = nouveauProduit.categoryId ?? nouveauProduit.category;
        if (typeof resolvedCategoryId === 'string' && !/^\d+$/.test(resolvedCategoryId)) {
            const matchByName = categories.find(
                (c) => c.name.toLowerCase() === resolvedCategoryId.toLowerCase()
            );
            resolvedCategoryId = matchByName ? matchByName.id : categories[0]?.id;
        } else if (resolvedCategoryId !== undefined && resolvedCategoryId !== null) {
            resolvedCategoryId = Number(resolvedCategoryId);
        } else {
            resolvedCategoryId = categories[0]?.id;
        }

        if (!resolvedCategoryId) {
            const msg =
                'Aucune catégorie disponible dans la base. Exécutez seed_stockflow ou créez une catégorie.';
            setErrorMessage(msg);
            throw new Error(msg);
        }

        const payload = {
            name: (nouveauProduit.name || '').trim(),
            category: resolvedCategoryId,
            unit_price: Number(
                nouveauProduit.price ?? nouveauProduit.unit_price ?? 0
            ).toFixed(2),
            stock_quantity: Math.max(
                0,
                Math.floor(Number(nouveauProduit.stock ?? nouveauProduit.stock_quantity ?? 0))
            ),
            min_stock_threshold: Math.max(
                0,
                Math.floor(
                    Number(nouveauProduit.minStock ?? nouveauProduit.min_stock_threshold ?? 5)
                )
            ),
        };

        if (nouveauProduit.sku && String(nouveauProduit.sku).trim()) {
            payload.sku = String(nouveauProduit.sku).trim().toUpperCase();
        }

        try {
            await api.createProduct(payload);
            await loadAllData();
            return true;
        } catch (err) {
            const msg = extractApiErrorMessage(err, 'Erreur lors de la création du produit.');
            setErrorMessage(msg);
            throw err;
        }
    };

    const handleDeleteProduct = async (productId) => {
        setErrorMessage(null);
        try {
            await api.deleteProduct(productId);
            await loadAllData();
        } catch (err) {
            setErrorMessage(
                extractApiErrorMessage(err, 'Erreur lors de la suppression du produit.')
            );
        }
    };

    const valeurTotaleStock =
        summary?.total_stock_value !== undefined
            ? Number(summary.total_stock_value)
            : produits.reduce((total, item) => total + item.stock * item.price, 0);

    const totalEntreesUnites = mouvements
        .filter((m) => m.type === 'Entrée')
        .reduce((acc, m) => acc + Math.abs(Number(String(m.quantite).replace('+', '')) || 0), 0);

    const totalSortiesUnites = mouvements
        .filter((m) => m.type === 'Sortie')
        .reduce((acc, m) => acc + Math.abs(Number(m.quantite) || 0), 0);

    const alertesStockFaible =
        summary?.low_stock_count !== undefined
            ? Number(summary.low_stock_count)
            : produits.filter((p) => p.stock <= p.minStock).length;

    const formatMontant = (montant) => `${Number(montant || 0).toLocaleString('fr-FR')} FCFA`;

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
                            <span className="text-lg font-bold tracking-wide block leading-tight">
                                StockFlow
                            </span>
                            <span className="text-xs text-[#FBF8F4]/60">Gestion de stock</span>
                        </div>
                    </div>

                    {companyName && (
                        <div className="mt-4 px-3 py-2 rounded-lg bg-[#FBF8F4]/10">
                            <p className="text-[11px] uppercase tracking-wider text-[#FBF8F4]/60">
                                Entreprise active
                            </p>
                            <p className="text-sm font-semibold truncate">{companyName}</p>
                        </div>
                    )}

                    <nav className="mt-5 flex flex-col gap-1.5 text-sm">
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

                <div className="pt-6 border-t border-[#FBF8F4]/10 flex flex-col gap-2.5">
                    <div className="px-2">
                        <p className="text-xs text-[#FBF8F4]/60">Connecté en tant que</p>
                        <p className="text-sm font-semibold truncate">
                            {userName} {isRoot ? '· Root' : ''}
                        </p>
                    </div>
                    {onSwitchCompany && (
                        <button
                            type="button"
                            onClick={onSwitchCompany}
                            className="w-full py-2 px-4 rounded-lg border border-[#FBF8F4]/20 text-sm text-[#FBF8F4]/90 hover:bg-[#FBF8F4]/10 transition cursor-pointer"
                        >
                            Changer d’entreprise
                        </button>
                    )}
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
                            Bonjour <span className="font-semibold text-[#1B1116]">{userName}</span> —{' '}
                            {currentHeader.subtitle}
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

                {errorMessage && (
                    <div className="mt-4 p-4 rounded-xl bg-[#C84B31]/10 border border-[#C84B31]/30 text-sm text-[#1B1116] flex items-center justify-between gap-4">
                        <span>{errorMessage}</span>
                        <div className="flex items-center gap-3 shrink-0">
                            <button
                                type="button"
                                onClick={() => loadAllData({ showLoader: true })}
                                className="text-xs font-semibold text-[#1B1116] hover:underline cursor-pointer"
                            >
                                Réessayer
                            </button>
                            <button
                                type="button"
                                onClick={() => setErrorMessage(null)}
                                className="text-xs font-semibold text-[#C84B31] hover:underline cursor-pointer"
                            >
                                Fermer
                            </button>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="mt-10 text-center text-sm text-[#1B1116]/70">
                        Chargement des données depuis l’API Django...
                    </div>
                ) : (
                    <>
                        {activeSection === 'produits' && (
                            <ProductsSection
                                produits={produits}
                                categories={categories}
                                categoryLabels={categoryLabels}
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
                                <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                    <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Valeur totale du stock
                                        </p>
                                        <p className="text-2xl font-bold mt-2 text-[#1B1116]">
                                            {formatMontant(valeurTotaleStock)}
                                        </p>
                                        <p className="text-xs text-[#1B1116]/60 mt-1">
                                            {produits.length} références actives
                                        </p>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Entrées récentes
                                        </p>
                                        <p className="text-2xl font-bold mt-2 text-emerald-700">
                                            +{totalEntreesUnites} unités
                                        </p>
                                        <p className="text-xs text-[#1B1116]/60 mt-1">
                                            Réapprovisionnements enregistrés
                                        </p>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Sorties récentes
                                        </p>
                                        <p className="text-2xl font-bold mt-2 text-[#C84B31]">
                                            -{totalSortiesUnites} unités
                                        </p>
                                        <p className="text-xs text-[#1B1116]/60 mt-1">
                                            Ventes & retraits de stock
                                        </p>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border border-[#C84B31]/30 shadow-sm">
                                        <p className="text-xs uppercase tracking-wider text-[#C84B31] font-semibold">
                                            Alertes stock faible
                                        </p>
                                        <p className="text-2xl font-bold mt-2 text-[#C84B31]">
                                            {alertesStockFaible}
                                        </p>
                                        <p className="text-xs text-[#1B1116]/60 mt-1">
                                            Produits sous le seuil minimal
                                        </p>
                                    </div>
                                </section>

                                <section className="mt-6 grid grid-cols-1 xl:grid-cols-3 gap-6">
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
                                                    <li
                                                        key={mvt.id}
                                                        className="p-4 flex items-center justify-between gap-3"
                                                    >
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
                                                                <span className="text-sm font-semibold">
                                                                    {mvt.produit}
                                                                </span>
                                                            </div>
                                                            <p className="text-xs text-[#1B1116]/60 mt-1">
                                                                {mvt.date}
                                                            </p>
                                                        </div>

                                                        <div className="text-right shrink-0">
                                                            <p
                                                                className={`text-sm font-bold ${
                                                                    estEntree
                                                                        ? 'text-emerald-700'
                                                                        : 'text-[#C84B31]'
                                                                }`}
                                                            >
                                                                {mvt.quantite}
                                                            </p>
                                                            <p className="text-xs text-[#1B1116]/70 mt-0.5">
                                                                {formatMontant(mvt.montant)}
                                                            </p>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>

                                    <div className="xl:col-span-2 bg-white rounded-2xl border border-[#1B1116]/10 shadow-sm overflow-hidden">
                                        <div className="p-5 border-b border-[#1B1116]/10 flex items-center justify-between">
                                            <h2 className="font-bold text-base">
                                                État du stock & montants
                                            </h2>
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
                                                            <tr
                                                                key={p.id}
                                                                className="hover:bg-[#FBF8F4]/70 transition"
                                                            >
                                                                <td className="py-3.5 px-5">
                                                                    <p className="font-semibold">{p.name}</p>
                                                                    <p className="text-xs text-[#1B1116]/60">
                                                                        {categoryLabels[p.categoryId] ||
                                                                            p.categoryName}{' '}
                                                                        · {p.sku}
                                                                    </p>
                                                                </td>
                                                                <td className="py-3.5 px-5 font-semibold">
                                                                    {p.stock}{' '}
                                                                    <span className="text-xs font-normal text-[#1B1116]/55">
                                                                        (min. {p.minStock})
                                                                    </span>
                                                                </td>
                                                                <td className="py-3.5 px-5 text-[#1B1116]/80">
                                                                    {formatMontant(p.price)}
                                                                </td>
                                                                <td className="py-3.5 px-5 font-bold">
                                                                    {formatMontant(montantProduit)}
                                                                </td>
                                                                <td className="py-3.5 px-5">
                                                                    <span
                                                                        className={`px-2.5 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${statut.className}`}
                                                                    >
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
                    </>
                )}
            </main>

            <MovementModal
                isOpen={isMovementModalOpen}
                onClose={() => setIsMovementModalOpen(false)}
                produits={produits}
                onSaveMovement={handleSaveMovement}
            />

            <NewProductModal
                isOpen={isNewProductModalOpen}
                onClose={() => setIsNewProductModalOpen(false)}
                categories={categories}
                onSaveProduct={handleSaveProduct}
            />
        </div>
    );
};