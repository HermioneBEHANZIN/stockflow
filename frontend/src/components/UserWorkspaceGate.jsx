import React, { useMemo, useState } from 'react';

const ROLE_LABELS = {
    CATEGORY_MANAGER: 'Category Manager',
    PRODUCT_MANAGER: 'Product Manager',
    MOVEMENT_MANAGER: 'Movement Manager',
};

const MenuIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="w-5 h-5"
        aria-hidden="true"
    >
        <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
);

const CloseIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="w-5 h-5"
        aria-hidden="true"
    >
        <path d="M6 6l12 12M18 6L6 18" />
    </svg>
);

const LogoutIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 shrink-0"
        aria-hidden="true"
    >
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="M16 17l5-5-5-5" />
        <path d="M21 12H9" />
    </svg>
);

const RefreshIcon = ({ spinning = false }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`w-3.5 h-3.5 shrink-0 ${spinning ? 'animate-spin' : ''}`}
        aria-hidden="true"
    >
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <path d="M21 3v6h-6" />
    </svg>
);

const ArrowRightIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 shrink-0"
        aria-hidden="true"
    >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
    </svg>
);

export const UserWorkspaceGate = ({
    user,
    memberships = [],
    activeCompanyId,
    revokedNotice,
    onSelectCompany,
    onRefresh,
    onLogout,
    loading = false,
}) => {
    const [desktopCollapsed, setDesktopCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarFilter, setSidebarFilter] = useState('active'); // 'active' | 'revoked'

    const activeMemberships = memberships.filter((m) => m.status === 'ACTIVE');
    const revokedMemberships = memberships.filter((m) => m.status !== 'ACTIVE');

    const effectiveFilter =
        sidebarFilter === 'revoked' && revokedMemberships.length === 0 ? 'active' : sidebarFilter;

    const displayName = user?.full_name || user?.username || 'Utilisateur';
    const initial = useMemo(() => {
        const trimmed = String(displayName).trim();
        return trimmed ? trimmed.charAt(0).toUpperCase() : 'U';
    }, [displayName]);

    const navItemClass = (isActive) =>
        `w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            isActive
                ? 'bg-[#FBF8F4] text-[#C84B31] shadow-xs'
                : 'text-[#FBF8F4]/95 hover:bg-[#1B1116]/20'
        }`;

    const sidebarBody = (
        <aside className="h-full w-72 bg-[#C84B31] text-[#FBF8F4] flex flex-col justify-between px-5 py-6 shadow-xl">
            <div className="space-y-6">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-2xl font-extrabold tracking-tight text-[#FBF8F4]">
                        StockFlow
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            setMobileOpen(false);
                            setDesktopCollapsed(true);
                        }}
                        aria-label="Replier la barre latérale"
                        className="p-1.5 rounded-lg text-[#FBF8F4]/85 hover:text-[#FBF8F4] hover:bg-[#1B1116]/15 transition cursor-pointer"
                    >
                        <CloseIcon />
                    </button>
                </div>

                {/* Résumé compact du compte */}
                <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-[#1B1116]/15 px-3 py-2">
                        <p className="text-[11px] font-medium text-[#FBF8F4]/75">Actives</p>
                        <p className="text-lg font-extrabold leading-tight text-[#FBF8F4]">
                            {activeMemberships.length}
                        </p>
                    </div>
                    <div className="rounded-xl bg-[#1B1116]/15 px-3 py-2">
                        <p className="text-[11px] font-medium text-[#FBF8F4]/75">Inactives</p>
                        <p className="text-lg font-extrabold leading-tight text-[#FBF8F4]">
                            {revokedMemberships.length}
                        </p>
                    </div>
                </div>

                {/* Navigation rapide */}
                <nav aria-label="Navigation espaces" className="space-y-1.5">
                    <button
                        type="button"
                        onClick={() => {
                            setSidebarFilter('active');
                            setMobileOpen(false);
                        }}
                        className={navItemClass(effectiveFilter === 'active')}
                    >
                        <span>Entreprises actives</span>
                        <span
                            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                effectiveFilter === 'active'
                                    ? 'bg-[#C84B31]/15 text-[#C84B31]'
                                    : 'bg-[#1B1116]/20 text-[#FBF8F4]'
                            }`}
                        >
                            {activeMemberships.length}
                        </span>
                    </button>

                    {revokedMemberships.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setSidebarFilter('revoked');
                                setMobileOpen(false);
                            }}
                            className={navItemClass(effectiveFilter === 'revoked')}
                        >
                            <span>Accès inactifs</span>
                            <span
                                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                    effectiveFilter === 'revoked'
                                        ? 'bg-[#C84B31]/15 text-[#C84B31]'
                                        : 'bg-[#1B1116]/20 text-[#FBF8F4]'
                                }`}
                            >
                                {revokedMemberships.length}
                            </span>
                        </button>
                    )}
                </nav>

                {/* Action secondaire discrète */}
                {typeof onRefresh === 'function' && (
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onRefresh}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#FBF8F4]/30 hover:bg-[#FBF8F4]/10 text-[#FBF8F4] text-xs font-semibold disabled:opacity-60 transition cursor-pointer"
                    >
                        <RefreshIcon spinning={loading} />
                        <span>{loading ? 'Vérification...' : 'Actualiser mes accès'}</span>
                    </button>
                )}

                {/* Rappel de sécurité / aide */}
                <p className="px-1 text-[11px] leading-relaxed text-[#FBF8F4]/75">
                    Chaque espace est isolé. Besoin d&apos;une affectation ? Contactez Root.
                </p>
            </div>

            <div className="flex-1" aria-hidden="true" />

            <div className="pt-5 border-t border-[#FBF8F4]/20 space-y-4">
                <div className="flex items-center gap-3">
                    <div
                        className="w-10 h-10 rounded-full bg-[#FBF8F4] text-[#C84B31] font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm"
                        aria-hidden="true"
                    >
                        {initial}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#FBF8F4] truncate">
                            {displayName}
                        </p>
                        {user?.username && user?.full_name && (
                            <p className="text-xs text-[#FBF8F4]/75 truncate">
                                @{user.username}
                            </p>
                        )}
                    </div>
                </div>

                {typeof onLogout === 'function' && (
                    <button
                        type="button"
                        onClick={onLogout}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B1116]/25 hover:bg-[#1B1116]/40 text-[#FBF8F4] text-sm font-semibold transition cursor-pointer"
                    >
                        <LogoutIcon />
                        <span>Se déconnecter</span>
                    </button>
                )}
            </div>
        </aside>
    );

    const showHeaderBar = desktopCollapsed || !mobileOpen;

    return (
        <div className="h-screen overflow-hidden bg-[#FBF8F4] text-[#1B1116] flex relative">
            <div
                className="pointer-events-none fixed -top-32 right-[-6rem] w-[28rem] h-[28rem] rounded-full bg-[#C84B31]/[0.06] blur-3xl"
                aria-hidden="true"
            />

            {!desktopCollapsed && (
                <div className="hidden md:block shrink-0 z-20 h-full overflow-y-auto">{sidebarBody}</div>
            )}

            {mobileOpen && (
                <div className="fixed inset-0 z-50 md:hidden flex">
                    <div className="relative z-10 h-full overflow-y-auto">{sidebarBody}</div>
                    <button
                        type="button"
                        aria-label="Fermer le menu"
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 bg-[#1B1116]/35 cursor-pointer"
                    />
                </div>
            )}

            <div className="flex-1 min-w-0 h-full flex flex-col relative z-10 overflow-hidden">
                {showHeaderBar && (
                    <header className="px-6 pt-5 pb-2 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-3">
                            {!mobileOpen && (
                                <button
                                    type="button"
                                    onClick={() => setMobileOpen(true)}
                                    aria-label="Ouvrir le menu"
                                    className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/80 border border-[#1B1116]/12 text-[#C84B31] hover:border-[#C84B31]/40 transition cursor-pointer"
                                >
                                    <MenuIcon />
                                </button>
                            )}

                            {desktopCollapsed && (
                                <button
                                    type="button"
                                    onClick={() => setDesktopCollapsed(false)}
                                    aria-label="Déplier la barre latérale"
                                    className="hidden md:inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/80 border border-[#1B1116]/12 text-[#C84B31] hover:border-[#C84B31]/40 transition cursor-pointer"
                                >
                                    <MenuIcon />
                                    <span className="text-sm font-extrabold tracking-tight">
                                        StockFlow
                                    </span>
                                </button>
                            )}
                        </div>
                    </header>
                )}

                <main className="flex-1 min-h-0 px-6 sm:px-12 pb-10 flex flex-col items-center justify-center overflow-hidden">
                    <div className="w-full max-w-2xl flex flex-col max-h-full space-y-6">
                        {revokedNotice && (
                            <div
                                role="alert"
                                className="px-5 py-3.5 rounded-2xl text-sm font-medium bg-red-100/90 text-red-900 border border-red-200 shrink-0"
                            >
                                {revokedNotice}
                            </div>
                        )}

                        {effectiveFilter === 'revoked' ? (
                            <div className="flex flex-col min-h-0 bg-white rounded-2xl border border-red-200/80 shadow-xs overflow-hidden">
                                <div className="px-6 py-5 border-b border-red-100 text-center space-y-1 shrink-0">
                                    <h1 className="text-2xl font-extrabold tracking-tight text-red-900">
                                        Accès inactifs / révoqués
                                    </h1>
                                    <p className="text-sm text-[#1B1116]/60">
                                        Votre statut est inactif sur ces entreprises : aucune action
                                        métier n&apos;est autorisée.
                                    </p>
                                </div>

                                <ul className="divide-y divide-red-100 overflow-y-auto text-sm">
                                    {revokedMemberships.map((m) => {
                                        const companyId = m.company_id ?? m.company?.id;
                                        const companyName =
                                            m.company_name ??
                                            m.company?.name ??
                                            `Entreprise #${companyId}`;
                                        return (
                                            <li
                                                key={m.id ?? `${companyId}-${m.role}`}
                                                className="flex flex-wrap items-center justify-between gap-2 bg-red-50/70 px-6 py-4"
                                            >
                                                <div>
                                                    <span className="font-semibold text-[#1B1116]">
                                                        {companyName}
                                                    </span>
                                                    <span className="text-xs font-mono text-[#1B1116]/65 ml-2">
                                                        {m.role_label ||
                                                            ROLE_LABELS[m.role] ||
                                                            m.role}
                                                    </span>
                                                </div>
                                                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                                    Inactif (Révoqué)
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ) : activeMemberships.length === 0 ? (
                            <div className="text-center space-y-5">
                                <div className="inline-flex items-center gap-3">
                                    <span className="h-px w-8 bg-[#C84B31]/45" aria-hidden="true" />
                                    <span className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#C84B31]">
                                        Bienvenue
                                    </span>
                                    <span className="h-px w-8 bg-[#C84B31]/45" aria-hidden="true" />
                                </div>

                                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1B1116]">
                                    Bienvenue,{' '}
                                    <span className="text-[#C84B31]">{displayName}</span>
                                </h1>

                                <p className="text-base sm:text-lg leading-[1.85] text-[#1B1116]/75 max-w-xl mx-auto font-normal">
                                    Vous êtes bien connecté à StockFlow. Votre compte n&apos;a pas
                                    encore d&apos;affectation active : vous pourrez éventuellement
                                    être affecté à une entreprise par l&apos;administrateur Root.
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col min-h-0 bg-white rounded-2xl border border-[#1B1116]/12 shadow-xs overflow-hidden">
                                <div className="px-6 py-5 border-b border-[#1B1116]/10 text-center space-y-1 shrink-0">
                                    <h1 className="text-2xl font-extrabold tracking-tight text-[#1B1116]">
                                        Vos entreprises actives
                                    </h1>
                                    <p className="text-sm text-[#1B1116]/60">
                                        Sélectionnez une entreprise pour accéder à votre espace.
                                    </p>
                                </div>

                                <ul className="divide-y divide-[#1B1116]/10 overflow-y-auto">
                                    {activeMemberships.map((m) => {
                                        const companyId = m.company_id ?? m.company?.id;
                                        const companyName =
                                            m.company_name ??
                                            m.company?.name ??
                                            `Entreprise #${companyId}`;
                                        const roleLabel =
                                            m.role_label || ROLE_LABELS[m.role] || m.role;
                                        const isCurrent =
                                            String(companyId) === String(activeCompanyId);

                                        return (
                                            <li key={m.id ?? `${companyId}-${m.role}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectCompany(m)}
                                                    className={`w-full text-left px-6 py-4 transition flex items-center justify-between gap-4 cursor-pointer ${
                                                        isCurrent
                                                            ? 'bg-[#C84B31]/10'
                                                            : 'bg-white hover:bg-[#FBF8F4]'
                                                    }`}
                                                >
                                                    <div className="min-w-0 space-y-1">
                                                        <p className="text-base font-extrabold text-[#1B1116] truncate">
                                                            {companyName}
                                                        </p>
                                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-bold bg-[#C84B31]/10 text-[#C84B31]">
                                                                {roleLabel}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                                Actif
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C84B31] shrink-0">
                                                        <span className="hidden sm:inline">Ouvrir</span>
                                                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FBF8F4] text-[#C84B31]">
                                                            <ArrowRightIcon />
                                                        </span>
                                                    </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
};