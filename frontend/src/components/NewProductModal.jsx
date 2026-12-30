import React, { useState, useEffect } from 'react';

function extractErrorMessage(err) {
    const data = err?.data;
    if (err?.status === 409 && data?.code === 'tenant_conflict') {
        return "Conflit d'entreprise : sélectionnez une société active avant de créer un produit.";
    }
    if (!data) return err?.message || 'Impossible de créer le produit sur le serveur.';
    if (typeof data === 'string') return data;
    if (data.detail) return data.detail;
    if (typeof data === 'object') {
        const firstKey = Object.keys(data)[0];
        if (firstKey) {
            const val = data[firstKey];
            const text = Array.isArray(val) ? val[0] : String(val);
            return `${firstKey} : ${text}`;
        }
    }
    return 'Impossible de créer le produit sur le serveur.';
}

export const NewProductModal = ({ isOpen, onClose, categories = [], onSaveProduct }) => {
    const hasCategories = Array.isArray(categories) && categories.length > 0;

    const [name, setName] = useState('');
    const [sku, setSku] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [price, setPrice] = useState('');
    const [stock, setStock] = useState('0');
    const [minStock, setMinStock] = useState('5');
    const [erreur, setErreur] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const defaultCatId = hasCategories ? categories[0].id : '';
        setName('');
        setSku('');
        setCategoryId(String(defaultCatId));
        setPrice('');
        setStock('0');
        setMinStock('5');
        setErreur('');
        setIsSubmitting(false);
    }, [isOpen, categories, hasCategories]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErreur('');

        const nomNettoye = name.trim();
        const skuNettoye = sku.trim().toUpperCase();
        const prixNum = Number(price);
        const stockNum = Number(stock);
        const minStockNum = Number(minStock);

        if (!hasCategories || !categoryId) {
            setErreur(
                'Aucune catégorie disponible pour cette entreprise. Créez-en une avant d’ajouter un produit.'
            );
            return;
        }

        if (!nomNettoye) {
            setErreur('Veuillez saisir le nom du produit.');
            return;
        }

        if (!Number.isFinite(prixNum) || prixNum <= 0) {
            setErreur('Veuillez saisir un prix unitaire supérieur à 0.');
            return;
        }

        if (!Number.isInteger(stockNum) || stockNum < 0) {
            setErreur('Le stock initial doit être un entier supérieur ou égal à 0.');
            return;
        }

        if (!Number.isInteger(minStockNum) || minStockNum < 0) {
            setErreur('Le seuil minimal doit être un entier supérieur ou égal à 0.');
            return;
        }

        setIsSubmitting(true);
        try {
            await onSaveProduct({
                categoryId: Number(categoryId),
                sku: skuNettoye,
                name: nomNettoye,
                price: prixNum,
                stock: stockNum,
                minStock: minStockNum,
            });
            onClose();
        } catch (err) {
            setErreur(extractErrorMessage(err));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-[#1B1116]/60 flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-white text-[#1B1116] rounded-2xl border border-[#1B1116]/15 shadow-xl overflow-hidden">
                {/* En-tête */}
                <div className="px-6 py-4 bg-[#1B1116] text-[#FBF8F4] flex items-center justify-between">
                    <h2 className="text-base font-bold tracking-wide">Ajouter un nouveau produit</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="text-[#FBF8F4]/70 hover:text-[#FBF8F4] text-lg leading-none cursor-pointer disabled:opacity-50"
                        aria-label="Fermer"
                    >
                        ✕
                    </button>
                </div>

                {/* Formulaire */}
                <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
                    {!hasCategories && (
                        <div className="rounded-lg border border-[#C84B31]/30 bg-[#C84B31]/10 px-3 py-2 text-xs font-semibold text-[#8f2d19]">
                            Aucune catégorie trouvée pour l’entreprise active.
                        </div>
                    )}

                    {/* Nom du produit */}
                    <div>
                        <label htmlFor="prd-name" className="block text-sm font-bold mb-1">
                            Nom du produit
                        </label>
                        <input
                            id="prd-name"
                            type="text"
                            value={name}
                            disabled={isSubmitting || !hasCategories}
                            onChange={(e) => {
                                setName(e.target.value);
                                setErreur('');
                            }}
                            placeholder="Ex: Microphone USB Studio"
                            className="w-full border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                        />
                    </div>

                    {/* SKU + Catégorie */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="prd-sku" className="block text-sm font-bold mb-1">
                                Référence (SKU){' '}
                                <span className="font-normal text-xs text-[#1B1116]/55">
                                    (optionnel)
                                </span>
                            </label>
                            <input
                                id="prd-sku"
                                type="text"
                                value={sku}
                                disabled={isSubmitting || !hasCategories}
                                onChange={(e) => {
                                    setSku(e.target.value);
                                    setErreur('');
                                }}
                                placeholder="Auto si vide (ex: SF-AUD-105)"
                                className="w-full border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                            />
                        </div>

                        <div>
                            <label htmlFor="prd-category" className="block text-sm font-bold mb-1">
                                Catégorie
                            </label>
                            <select
                                id="prd-category"
                                value={categoryId}
                                disabled={isSubmitting || !hasCategories}
                                onChange={(e) => {
                                    setCategoryId(e.target.value);
                                    setErreur('');
                                }}
                                className="w-full bg-white border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                            >
                                {!hasCategories ? (
                                    <option value="">Aucune catégorie disponible</option>
                                ) : (
                                    categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name || cat.label}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                    </div>

                    {/* Prix unitaire + Stock initial + Seuil min */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="prd-price" className="block text-sm font-bold mb-1">
                                Prix (FCFA)
                            </label>
                            <input
                                id="prd-price"
                                type="number"
                                min="1"
                                step="1"
                                value={price}
                                disabled={isSubmitting || !hasCategories}
                                onChange={(e) => {
                                    setPrice(e.target.value);
                                    setErreur('');
                                }}
                                placeholder="35000"
                                className="w-full border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                            />
                        </div>

                        <div>
                            <label htmlFor="prd-stock" className="block text-sm font-bold mb-1">
                                Stock initial
                            </label>
                            <input
                                id="prd-stock"
                                type="number"
                                min="0"
                                step="1"
                                value={stock}
                                disabled={isSubmitting || !hasCategories}
                                onChange={(e) => {
                                    setStock(e.target.value);
                                    setErreur('');
                                }}
                                className="w-full border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                            />
                        </div>

                        <div>
                            <label htmlFor="prd-min-stock" className="block text-sm font-bold mb-1">
                                Seuil alerte
                            </label>
                            <input
                                id="prd-min-stock"
                                type="number"
                                min="0"
                                step="1"
                                value={minStock}
                                disabled={isSubmitting || !hasCategories}
                                onChange={(e) => {
                                    setMinStock(e.target.value);
                                    setErreur('');
                                }}
                                className="w-full border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                            />
                        </div>
                    </div>

                    {erreur && (
                        <p className="text-xs font-semibold text-[#C84B31] bg-[#C84B31]/10 px-3 py-2 rounded-lg">
                            {erreur}
                        </p>
                    )}

                    {/* Boutons */}
                    <div className="mt-2 flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#1B1116]/5 transition cursor-pointer disabled:opacity-50"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !hasCategories}
                            className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:bg-[#b03e27] transition cursor-pointer disabled:opacity-50"
                        >
                            {isSubmitting ? 'Création...' : 'Créer le produit'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};