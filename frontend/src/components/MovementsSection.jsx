import React, { useState } from 'react';

export const MovementsSection = ({
    mouvements = [],
    formatMontant = (montant) => `${Number(montant || 0).toLocaleString('fr-FR')} FCFA`,
    onOpenMovement,
}) => {
    const [typeFiltre, setTypeFiltre] = useState('all');
    const [recherche, setRecherche] = useState('');

    const mouvementsFiltres = mouvements.filter((mvt) => {
        const matchType = typeFiltre === 'all' || mvt.type === typeFiltre;
        const terme = recherche.trim().toLowerCase();
        const matchRecherche =
            !terme ||
            String(mvt.produit || '').toLowerCase().includes(terme) ||
            String(mvt.note || '').toLowerCase().includes(terme);
        return matchType && matchRecherche;
    });

    const totalMontantEntrees = mouvements
        .filter((m) => m.type === 'Entrée')
        .reduce((acc, m) => acc + (Number(m.montant) || 0), 0);

    const totalMontantSorties = mouvements
        .filter((m) => m.type === 'Sortie')
        .reduce((acc, m) => acc + (Number(m.montant) || 0), 0);

    return (
        <section className="mt-6 flex flex-col gap-6">
            {/* Résumé financier des mouvements */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                    <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                        Total des mouvements
                    </p>
                    <p className="text-2xl font-bold mt-2 text-[#1B1116]">
                        {mouvements.length} opérations
                    </p>
                    <p className="text-xs text-[#1B1116]/60 mt-1">
                        Entrées et sorties cumulées
                    </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                    <p className="text-xs uppercase tracking-wider text-emerald-700 font-semibold">
                        Valeur des entrées
                    </p>
                    <p className="text-2xl font-bold mt-2 text-emerald-700">
                        +{formatMontant(totalMontantEntrees)}
                    </p>
                    <p className="text-xs text-[#1B1116]/60 mt-1">
                        Approvisionnements enregistrés
                    </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm">
                    <p className="text-xs uppercase tracking-wider text-[#C84B31] font-semibold">
                        Valeur des sorties
                    </p>
                    <p className="text-2xl font-bold mt-2 text-[#C84B31]">
                        -{formatMontant(totalMontantSorties)}
                    </p>
                    <p className="text-xs text-[#1B1116]/60 mt-1">
                        Ventes et retraits de stock
                    </p>
                </div>
            </div>

            {/* Barre de filtres & bouton */}
            <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                    <input
                        type="search"
                        value={recherche}
                        onChange={(e) => setRecherche(e.target.value)}
                        placeholder="Rechercher par produit ou note..."
                        className="w-full sm:w-64 border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm placeholder:text-[#1B1116]/45 focus:outline-none focus:border-[#C84B31]"
                    />

                    <div className="inline-flex rounded-lg border border-[#1B1116]/15 p-1 bg-[#FBF8F4]">
                        {[
                            { id: 'all', label: 'Tous' },
                            { id: 'Entrée', label: 'Entrées' },
                            { id: 'Sortie', label: 'Sorties' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setTypeFiltre(tab.id)}
                                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                                    typeFiltre === tab.id
                                        ? 'bg-[#1B1116] text-[#FBF8F4]'
                                        : 'text-[#1B1116]/75 hover:text-[#1B1116]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onOpenMovement}
                    className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:bg-[#b03e27] transition cursor-pointer whitespace-nowrap"
                >
                    + Entrée / Sortie
                </button>
            </div>

            {/* Tableau de l'historique */}
            <div className="bg-white rounded-2xl border border-[#1B1116]/10 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-[#1B1116]/10 flex items-center justify-between">
                    <h2 className="font-bold text-base">Journal des mouvements</h2>
                    <span className="text-xs text-[#1B1116]/60">
                        {mouvementsFiltres.length} opération(s) affichée(s)
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#1B1116]/5 text-xs uppercase tracking-wider text-[#1B1116]/70">
                                <th className="py-3 px-5 font-semibold">Type</th>
                                <th className="py-3 px-5 font-semibold">Produit</th>
                                <th className="py-3 px-5 font-semibold">Quantité</th>
                                <th className="py-3 px-5 font-semibold">Montant</th>
                                <th className="py-3 px-5 font-semibold text-right">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1B1116]/10 text-sm">
                            {mouvementsFiltres.length > 0 ? (
                                mouvementsFiltres.map((mvt) => {
                                    const estEntree = mvt.type === 'Entrée';
                                    return (
                                        <tr
                                            key={mvt.id}
                                            className="hover:bg-[#FBF8F4]/70 transition"
                                        >
                                            <td className="py-3.5 px-5">
                                                <span
                                                    className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                                                        estEntree
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : 'bg-[#C84B31]/15 text-[#C84B31]'
                                                    }`}
                                                >
                                                    {mvt.type}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <p className="font-semibold">{mvt.produit}</p>
                                                {mvt.note && (
                                                    <p className="text-xs text-[#1B1116]/60 mt-0.5">
                                                        {mvt.note}
                                                    </p>
                                                )}
                                            </td>
                                            <td
                                                className={`py-3.5 px-5 font-bold ${
                                                    estEntree
                                                        ? 'text-emerald-700'
                                                        : 'text-[#C84B31]'
                                                }`}
                                            >
                                                {mvt.quantite} unités
                                            </td>
                                            <td className="py-3.5 px-5 font-semibold text-[#1B1116]">
                                                {formatMontant(mvt.montant)}
                                            </td>
                                            <td className="py-3.5 px-5 text-right text-xs text-[#1B1116]/65">
                                                {mvt.date}
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="py-8 px-5 text-center text-sm text-[#1B1116]/60"
                                    >
                                        Aucun mouvement trouvé pour ce filtre.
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