import React, { useState } from 'react';

const defaultFormatMontant = (montant) =>
    `${Number(montant || 0).toLocaleString('fr-FR')} FCFA`;

const defaultGetStatutProduit = (produit) => {
    if ((Number(produit?.stock) || 0) === 0) {
        return { label: 'Rupture', className: 'bg-[#1B1116] text-[#FBF8F4]' };
    }
    if ((Number(produit?.stock) || 0) <= (Number(produit?.minStock) || 0)) {
        return { label: 'Stock faible', className: 'bg-[#C84B31]/15 text-[#C84B31]' };
    }
    return { label: 'En stock', className: 'bg-emerald-100 text-emerald-800' };
};

export const ProductsSection = ({
    produits = [],
    categories = [],
    categoryLabels = {},
    formatMontant = defaultFormatMontant,
    getStatutProduit = defaultGetStatutProduit,
    onOpenNewProduct,
    onOpenMovement,
    onDeleteProduct,
}) => {
    const [recherche, setRecherche] = useState('');
    const [categorieFiltre, setCategorieFiltre] = useState('all');
    const [statutFiltre, setStatutFiltre] = useState('all');
    const [deletingId, setDeletingId] = useState(null);

    const categoryOptions = [
        { id: 'all', label: 'Toutes catégories' },
        ...categories.map((cat) => ({
            id: String(cat.id),
            label: cat.name,
        })),
    ];

    const produitsFiltres = produits.filter((p) => {
        const terme = recherche.trim().toLowerCase();
        const matchRecherche =
            !terme ||
            String(p.name || '').toLowerCase().includes(terme) ||
            String(p.sku || '').toLowerCase().includes(terme);

        const matchCategorie =
            categorieFiltre === 'all' || String(p.categoryId) === categorieFiltre;

        const statutLabel = getStatutProduit(p).label;
        const matchStatut = statutFiltre === 'all' || statutLabel === statutFiltre;

        return matchRecherche && matchCategorie && matchStatut;
    });

    const montantFiltreTotal = produitsFiltres.reduce(
        (acc, p) => acc + (Number(p.stock) || 0) * (Number(p.price) || 0),
        0
    );

    const unitesFiltreesTotal = produitsFiltres.reduce(
        (acc, p) => acc + (Number(p.stock) || 0),
        0
    );

    const handleDeleteClick = async (produit) => {
        if (!onDeleteProduct) return;
        if (!window.confirm(`Supprimer définitivement « ${produit.name} » ?`)) {
            return;
        }
        setDeletingId(produit.id);
        try {
            await onDeleteProduct(produit.id);
        } catch {
            // L'erreur est déjà remontée et affichée par DashboardPage
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section className="mt-6 flex flex-col gap-6">
            {/* Barre de filtres & recherche */}
            <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                    <input
                        type="search"
                        value={recherche}
                        onChange={(e) => setRecherche(e.target.value)}
                        placeholder="Rechercher un produit ou SKU..."
                        className="w-full sm:w-64 border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm placeholder:text-[#1B1116]/45 focus:outline-none focus:border-[#C84B31]"
                    />

                    <select
                        value={categorieFiltre}
                        onChange={(e) => setCategorieFiltre(e.target.value)}
                        className="bg-white border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-[#C84B31]"
                    >
                        {categoryOptions.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.label}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statutFiltre}
                        onChange={(e) => setStatutFiltre(e.target.value)}
                        className="bg-white border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-[#C84B31]"
                    >
                        <option value="all">Tous les états</option>
                        <option value="En stock">En stock</option>
                        <option value="Stock faible">Stock faible</option>
                        <option value="Rupture">Rupture</option>
                    </select>
                </div>

                <div className="flex items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#1B1116]/10">
                    <div className="text-left lg:text-right">
                        <p className="text-xs text-[#1B1116]/60">Montant sélectionné</p>
                        <p className="text-base font-bold text-[#1B1116]">
                            {formatMontant(montantFiltreTotal)}{' '}
                            <span className="text-xs font-normal text-[#1B1116]/60">
                                ({unitesFiltreesTotal} u.)
                            </span>
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenNewProduct}
                        className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:bg-[#b03e27] transition cursor-pointer whitespace-nowrap"
                    >
                        + Nouveau produit
                    </button>
                </div>
            </div>

            {/* Tableau complet Produits & Montants */}
            <div className="bg-white rounded-2xl border border-[#1B1116]/10 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-[#1B1116]/10 flex items-center justify-between">
                    <h2 className="font-bold text-base">Catalogue & valorisation</h2>
                    <span className="text-xs text-[#1B1116]/60">
                        {produitsFiltres.length} produit(s) affiché(s)
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#1B1116]/5 text-xs uppercase tracking-wider text-[#1B1116]/70">
                                <th className="py-3 px-5 font-semibold">SKU</th>
                                <th className="py-3 px-5 font-semibold">Produit</th>
                                <th className="py-3 px-5 font-semibold">Catégorie</th>
                                <th className="py-3 px-5 font-semibold">Stock</th>
                                <th className="py-3 px-5 font-semibold">Prix unit.</th>
                                <th className="py-3 px-5 font-semibold">Montant total</th>
                                <th className="py-3 px-5 font-semibold">État</th>
                                <th className="py-3 px-5 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1B1116]/10 text-sm">
                            {produitsFiltres.length > 0 ? (
                                produitsFiltres.map((p) => {
                                    const statut = getStatutProduit(p);
                                    const montantTotal =
                                        (Number(p.stock) || 0) * (Number(p.price) || 0);
                                    const isDeleting = deletingId === p.id;
                                    return (
                                        <tr key={p.id} className="hover:bg-[#FBF8F4]/70 transition">
                                            <td className="py-3.5 px-5 font-mono text-xs text-[#1B1116]/75">
                                                {p.sku}
                                            </td>
                                            <td className="py-3.5 px-5 font-semibold">{p.name}</td>
                                            <td className="py-3.5 px-5 text-[#1B1116]/80">
                                                {categoryLabels[p.categoryId] ||
                                                    p.categoryName ||
                                                    p.categoryId}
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
                                                {formatMontant(montantTotal)}
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <span
                                                    className={`px-2.5 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${statut.className}`}
                                                >
                                                    {statut.label}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={onOpenMovement}
                                                        className="px-3 py-1 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#1B1116]/5 transition cursor-pointer"
                                                    >
                                                        Mouvement
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isDeleting}
                                                        onClick={() => handleDeleteClick(p)}
                                                        className="px-3 py-1 rounded-lg bg-[#C84B31]/10 text-[#C84B31] text-xs font-semibold hover:bg-[#C84B31] hover:text-[#FBF8F4] transition cursor-pointer disabled:opacity-50"
                                                    >
                                                        {isDeleting ? 'Suppression...' : 'Supprimer'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="py-8 px-5 text-center text-sm text-[#1B1116]/60"
                                    >
                                        Aucun produit ne correspond aux filtres sélectionnés.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
};