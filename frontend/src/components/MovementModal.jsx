import React, { useState, useEffect } from 'react';

function extractErrorMessage(err) {
    const data = err?.data;
    if (err?.status === 409 && data?.code === 'tenant_conflict') {
        return "Conflit d'entreprise : sélectionnez une société active avant d'enregistrer.";
    }
    if (!data) return err?.message || "Impossible d'enregistrer le mouvement sur le serveur.";
    if (typeof data === 'string') return data;
    if (data.detail) return data.detail;
    if (data.non_field_errors) {
        return Array.isArray(data.non_field_errors) ? data.non_field_errors[0] : data.non_field_errors;
    }
    if (typeof data === 'object') {
        const firstKey = Object.keys(data)[0];
        if (firstKey) {
            const val = data[firstKey];
            return Array.isArray(val) ? val[0] : String(val);
        }
    }
    return "Impossible d'enregistrer le mouvement sur le serveur.";
}

export const MovementModal = ({ isOpen, onClose, produits, onSaveMovement }) => {
    const [type, setType] = useState('Entrée');
    const [productId, setProductId] = useState('');
    const [quantite, setQuantite] = useState('');
    const [note, setNote] = useState('');
    const [erreur, setErreur] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setType('Entrée');
        setProductId(produits.length > 0 ? String(produits[0].id) : '');
        setQuantite('');
        setNote('');
        setErreur('');
        setIsSubmitting(false);
    }, [isOpen, produits]);

    if (!isOpen) return null;

    const produitSelectionne = produits.find((p) => String(p.id) === String(productId));
    const qteNum = Number(quantite);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErreur('');

        if (!produitSelectionne) {
            setErreur('Aucun produit disponible dans cette entreprise.');
            return;
        }

        if (!Number.isInteger(qteNum) || qteNum <= 0) {
            setErreur('Veuillez saisir une quantité entière supérieure à 0.');
            return;
        }

        if (type === 'Sortie' && qteNum > produitSelectionne.stock) {
            setErreur(
                `Stock insuffisant : seulement ${produitSelectionne.stock} unité(s) disponible(s).`
            );
            return;
        }

        setIsSubmitting(true);
        try {
            await onSaveMovement({
                type,
                productId: produitSelectionne.id,
                quantite: qteNum,
                note: note.trim() || undefined,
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
            <div className="w-full max-w-md bg-white text-[#1B1116] rounded-2xl border border-[#1B1116]/15 shadow-xl overflow-hidden">
                <div className="px-6 py-4 bg-[#1B1116] text-[#FBF8F4] flex items-center justify-between">
                    <h2 className="text-base font-bold tracking-wide">Enregistrer un mouvement</h2>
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

                <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
                    <div>
                        <label className="block text-sm font-bold mb-1.5">Type de mouvement</label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => {
                                    setType('Entrée');
                                    setErreur('');
                                }}
                                className={`py-2 px-3 rounded-lg text-sm font-semibold border transition cursor-pointer ${
                                    type === 'Entrée'
                                        ? 'bg-emerald-700 text-white border-emerald-700'
                                        : 'bg-[#FBF8F4] text-[#1B1116] border-[#1B1116]/20 hover:bg-[#1B1116]/5'
                                }`}
                            >
                                + Entrée (Ajout)
                            </button>
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => {
                                    setType('Sortie');
                                    setErreur('');
                                }}
                                className={`py-2 px-3 rounded-lg text-sm font-semibold border transition cursor-pointer ${
                                    type === 'Sortie'
                                        ? 'bg-[#C84B31] text-[#FBF8F4] border-[#C84B31]'
                                        : 'bg-[#FBF8F4] text-[#1B1116] border-[#1B1116]/20 hover:bg-[#1B1116]/5'
                                }`}
                            >
                                - Sortie (Retrait)
                            </button>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="mvt-produit" className="block text-sm font-bold mb-1.5">
                            Produit concerné
                        </label>
                        <select
                            id="mvt-produit"
                            value={productId}
                            disabled={isSubmitting || produits.length === 0}
                            onChange={(e) => {
                                setProductId(e.target.value);
                                setErreur('');
                            }}
                            className="w-full bg-white border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                        >
                            {produits.length === 0 ? (
                                <option value="">Aucun produit disponible</option>
                            ) : (
                                produits.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} (Stock : {p.stock})
                                    </option>
                                ))
                            )}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="mvt-quantite" className="block text-sm font-bold mb-1.5">
                            Quantité
                        </label>
                        <input
                            id="mvt-quantite"
                            type="number"
                            min="1"
                            step="1"
                            value={quantite}
                            disabled={isSubmitting || produits.length === 0}
                            onChange={(e) => {
                                setQuantite(e.target.value);
                                setErreur('');
                            }}
                            placeholder="Ex: 5"
                            className="w-full border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                        />
                        {produitSelectionne && qteNum > 0 && (
                            <p className="text-xs text-[#1B1116]/65 mt-1.5">
                                Montant estimé :{' '}
                                <span className="font-semibold text-[#1B1116]">
                                    {(qteNum * produitSelectionne.price).toLocaleString('fr-FR')} FCFA
                                </span>
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="mvt-note" className="block text-sm font-bold mb-1.5">
                            Note (optionnel)
                        </label>
                        <input
                            id="mvt-note"
                            type="text"
                            value={note}
                            disabled={isSubmitting || produits.length === 0}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Ex: Réapprovisionnement fournisseur"
                            className="w-full border border-[#1B1116]/25 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31] disabled:opacity-60"
                        />
                    </div>

                    {erreur && (
                        <p className="text-xs font-semibold text-[#C84B31] bg-[#C84B31]/10 px-3 py-2 rounded-lg">
                            {erreur}
                        </p>
                    )}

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
                            disabled={isSubmitting || produits.length === 0}
                            className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:bg-[#b03e27] transition cursor-pointer disabled:opacity-50"
                        >
                            {isSubmitting ? 'Enregistrement...' : 'Valider le mouvement'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};