import React, { useCallback, useEffect, useMemo, useState } from 'react';

const ROLES = [
    { value: 'CATEGORY_MANAGER', label: 'Category Manager' },
    { value: 'PRODUCT_MANAGER', label: 'Product Manager' },
    { value: 'MOVEMENT_MANAGER', label: 'Movement Manager' },
];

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

const ArrowLeftIcon = () => (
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
        <path d="M19 12H5" />
        <path d="m12 19-7-7 7-7" />
    </svg>
);

export const RootConsoleSection = ({ apiRequest, onDataChanged, user, onLogout }) => {
    const [companies, setCompanies] = useState([]);
    const [users, setUsers] = useState([]);
    const [memberships, setMemberships] = useState([]);
    const [history, setHistory] = useState([]);

    // 'assignments' | 'companies' | 'users' | 'userDetail' | 'history'
    const [activeView, setActiveView] = useState('assignments');
    const [selectedUser, setSelectedUser] = useState(null);

    // Modales
    const [showCreateCompanyModal, setShowCreateCompanyModal] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [pendingRevokeMembership, setPendingRevokeMembership] = useState(null);

    // Info-bulle au survol d'un utilisateur inscrit
    const [userTooltip, setUserTooltip] = useState(null);

    // Sidebar responsive
    const [desktopCollapsed, setDesktopCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    const [companyName, setCompanyName] = useState('');
    const [assignForm, setAssignForm] = useState({
        user_id: '',
        company_id: '',
        role: 'PRODUCT_MANAGER',
        reason: '',
    });

    // Barres de recherche par mot-clé
    const [membershipFilter, setMembershipFilter] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [userFilter, setUserFilter] = useState('');
    const [userDetailFilter, setUserDetailFilter] = useState('');
    const [historyFilter, setHistoryFilter] = useState('');

    const [feedback, setFeedback] = useState(null);
    const [busy, setBusy] = useState(false);

    const displayName = user?.full_name || user?.username || 'Root';
    const initial = useMemo(() => {
        const trimmed = String(displayName).trim();
        return trimmed ? trimmed.charAt(0).toUpperCase() : 'R';
    }, [displayName]);

    const loadAll = useCallback(async () => {
        try {
            const [comps, usrs, mems, hist] = await Promise.all([
                apiRequest('/root/companies/'),
                apiRequest('/root/users/'),
                apiRequest('/root/memberships/'),
                apiRequest('/root/history/'),
            ]);

            const companyList = Array.isArray(comps) ? comps : [];
            const userList = Array.isArray(usrs) ? usrs : [];
            const membershipList = Array.isArray(mems) ? mems : [];
            const historyList = Array.isArray(hist) ? hist : [];

            setCompanies(companyList);
            setUsers(userList);
            setMemberships(membershipList);
            setHistory(historyList);

            setSelectedUser((current) => {
                if (!current) return null;
                return userList.find((u) => String(u.id) === String(current.id)) || current;
            });

            setAssignForm((prev) => ({
                user_id:
                    prev.user_id && userList.some((u) => String(u.id) === String(prev.user_id))
                        ? prev.user_id
                        : userList[0]
                          ? String(userList[0].id)
                          : '',
                company_id:
                    prev.company_id &&
                    companyList.some((c) => String(c.id) === String(prev.company_id))
                        ? prev.company_id
                        : companyList[0]
                          ? String(companyList[0].id)
                          : '',
                role: prev.role || 'PRODUCT_MANAGER',
                reason: prev.reason || '',
            }));
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err?.message || "Erreur lors du chargement de l'Espace Root.",
            });
        }
    }, [apiRequest]);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const notifyParent = async () => {
        if (typeof onDataChanged === 'function') {
            await onDataChanged();
        }
    };

    const handleCreateCompany = async (e) => {
        e.preventDefault();
        const trimmed = companyName.trim();
        if (!trimmed) return;

        setBusy(true);
        setFeedback(null);
        try {
            const created = await apiRequest('/root/companies/', {
                method: 'POST',
                body: JSON.stringify({ name: trimmed }),
            });
            setCompanyName('');
            setShowCreateCompanyModal(false);
            await loadAll();
            setAssignForm((prev) => ({
                ...prev,
                company_id: created?.id ? String(created.id) : prev.company_id,
            }));
            await notifyParent();
            setFeedback({
                type: 'success',
                text: `Entreprise « ${created.name} » créée.`,
            });
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err?.message || "Impossible de créer l'entreprise.",
            });
        } finally {
            setBusy(false);
        }
    };

    const handleAssignRole = async (e) => {
        e.preventDefault();
        if (!assignForm.user_id || !assignForm.company_id) return;

        setBusy(true);
        setFeedback(null);
        try {
            await apiRequest('/root/memberships/', {
                method: 'POST',
                body: JSON.stringify({
                    user_id: Number(assignForm.user_id),
                    company_id: Number(assignForm.company_id),
                    role: assignForm.role,
                    reason: assignForm.reason.trim(),
                }),
            });
            setAssignForm((prev) => ({ ...prev, reason: '' }));
            setShowAssignModal(false);
            await loadAll();
            await notifyParent();
            setFeedback({
                type: 'success',
                text: 'Affectation enregistrée (statut actif).',
            });
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err?.message || "Échec de l'affectation du rôle.",
            });
        } finally {
            setBusy(false);
        }
    };

    const confirmRevoke = async () => {
        const membership = pendingRevokeMembership;
        if (!membership) return;

        setBusy(true);
        setFeedback(null);
        try {
            await apiRequest(`/root/memberships/${membership.id}/revoke/`, {
                method: 'POST',
                body: JSON.stringify({ reason: "Révoqué depuis l'Espace Root." }),
            });
            setPendingRevokeMembership(null);
            await loadAll();
            await notifyParent();
            setFeedback({
                type: 'success',
                text: `Accès révoqué pour ${membership.username} sur ${membership.company_name} (statut inactif).`,
            });
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err?.message || 'Impossible de révoquer cet accès.',
            });
        } finally {
            setBusy(false);
        }
    };

    const filteredMemberships = useMemo(() => {
        const q = membershipFilter.trim().toLowerCase();
        if (!q) return memberships;
        return memberships.filter((m) =>
            [
                m.username,
                m.email,
                m.company_name,
                m.role,
                m.role_label,
                m.status,
            ]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(q))
        );
    }, [memberships, membershipFilter]);

    const filteredCompanies = useMemo(() => {
        const q = companyFilter.trim().toLowerCase();
        if (!q) return companies;
        return companies.filter((c) =>
            [c.name, c.active_members_count]
                .filter((val) => val !== undefined && val !== null)
                .some((val) => String(val).toLowerCase().includes(q))
        );
    }, [companies, companyFilter]);

    const filteredUsers = useMemo(() => {
        const q = userFilter.trim().toLowerCase();
        if (!q) return users;
        return users.filter((u) =>
            [u.full_name, u.username, u.email]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(q))
        );
    }, [users, userFilter]);

    const selectedUserMemberships = useMemo(() => {
        if (!selectedUser) return [];
        const fromUser = Array.isArray(selectedUser.memberships) ? selectedUser.memberships : [];
        const source =
            fromUser.length > 0
                ? fromUser
                : memberships.filter(
                      (m) =>
                          String(m.user_id) === String(selectedUser.id) ||
                          m.email === selectedUser.email
                  );
        const q = userDetailFilter.trim().toLowerCase();
        if (!q) return source;
        return source.filter((m) =>
            [m.company_name, m.role, m.role_label, m.status]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(q))
        );
    }, [selectedUser, memberships, userDetailFilter]);

    const filteredHistory = useMemo(() => {
        const q = historyFilter.trim().toLowerCase();
        if (!q) return history;
        return history.filter((item) =>
            [
                item.company_name,
                item.username,
                item.email,
                item.role,
                item.role_label,
                item.event_label,
                item.actor,
            ]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(q))
        );
    }, [history, historyFilter]);

    const closeMobileAndSelectView = (view) => {
        setActiveView(view);
        if (view !== 'userDetail') {
            setSelectedUser(null);
            setUserDetailFilter('');
        }
        setUserTooltip(null);
        setMobileOpen(false);
    };

    const handleOpenUserDetail = (targetUser) => {
        setUserTooltip(null);
        setSelectedUser(targetUser);
        setUserDetailFilter('');
        setActiveView('userDetail');
    };

    const navItemClass = (isActive) =>
        `w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            isActive
                ? 'bg-[#FBF8F4] text-[#C84B31] shadow-xs'
                : 'text-[#FBF8F4]/95 hover:bg-[#1B1116]/20'
        }`;

    const searchInputClass =
        'border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm bg-[#FBF8F4]/60 focus:bg-white focus:outline-none focus:border-[#C84B31] w-full sm:w-72';

    const sidebarBody = (
        <aside className="h-full min-h-full w-72 bg-[#C84B31] text-[#FBF8F4] flex flex-col justify-between px-5 py-6 shadow-xl">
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

                <nav aria-label="Navigation Root" className="space-y-1.5">
                    <button
                        type="button"
                        onClick={() => closeMobileAndSelectView('assignments')}
                        className={navItemClass(activeView === 'assignments')}
                    >
                        Affectations &amp; révocations
                    </button>

                    <button
                        type="button"
                        onClick={() => closeMobileAndSelectView('companies')}
                        className={navItemClass(activeView === 'companies')}
                    >
                        Liste des entreprises ({companies.length})
                    </button>

                    <button
                        type="button"
                        onClick={() => closeMobileAndSelectView('users')}
                        className={navItemClass(
                            activeView === 'users' || activeView === 'userDetail'
                        )}
                    >
                        Utilisateurs inscrits ({users.length})
                    </button>

                    <button
                        type="button"
                        onClick={() => closeMobileAndSelectView('history')}
                        className={navItemClass(activeView === 'history')}
                    >
                        Historique dynamique
                    </button>
                </nav>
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

    const viewTitles = {
        assignments: 'Affectations & contrôle de révocation',
        companies: 'Liste des entreprises',
        users: 'Utilisateurs inscrits',
        userDetail: selectedUser
            ? `Entreprises & rôles — ${selectedUser.full_name || selectedUser.username}`
            : 'Détail utilisateur',
        history: 'Historique dynamique des affectations',
    };

    return (
        <div className="h-screen overflow-hidden bg-[#FBF8F4] text-[#1B1116] flex flex-col">
            {/* Navbar du haut blanche */}
            <header className="bg-white text-[#1B1116] px-5 py-3.5 flex items-center justify-between gap-3 border-b border-[#1B1116]/10 shrink-0 z-30">
                <div className="flex items-center gap-3">
                    {!mobileOpen && (
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Ouvrir le menu"
                            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FBF8F4] border border-[#1B1116]/15 hover:border-[#C84B31]/40 text-[#C84B31] cursor-pointer"
                        >
                            <MenuIcon />
                        </button>
                    )}

                    {desktopCollapsed && (
                        <button
                            type="button"
                            onClick={() => setDesktopCollapsed(false)}
                            aria-label="Déplier la barre latérale"
                            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FBF8F4] border border-[#1B1116]/15 hover:border-[#C84B31]/40 text-[#C84B31] cursor-pointer"
                        >
                            <MenuIcon />
                        </button>
                    )}

                    <span className="font-extrabold tracking-tight text-lg text-[#C84B31]">
                        StockFlow
                    </span>
                </div>

                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#C84B31]/12 text-[#C84B31]">
                    Root
                </span>
            </header>

            <div className="flex-1 flex min-h-0 overflow-hidden">
                {!desktopCollapsed && (
                    <div className="hidden md:block shrink-0 h-full overflow-y-auto">
                        {sidebarBody}
                    </div>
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

                <main className="flex-1 min-w-0 h-full overflow-y-auto p-6 sm:p-8 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-[#1B1116]/10">
                        <div className="flex items-center gap-3">
                            {activeView !== 'assignments' && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (activeView === 'userDetail') {
                                            setActiveView('users');
                                            setSelectedUser(null);
                                            setUserDetailFilter('');
                                        } else {
                                            setActiveView('assignments');
                                        }
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                >
                                    <ArrowLeftIcon />
                                    <span>Retour</span>
                                </button>
                            )}
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#C84B31]">
                                    Espace Root
                                </p>
                                <h1 className="text-xl font-bold text-[#1B1116]">
                                    {viewTitles[activeView]}
                                </h1>
                            </div>
                        </div>
                    </div>

                    {feedback && (
                        <div
                            role="status"
                            className={`px-4 py-3 rounded-xl text-sm font-medium ${
                                feedback.type === 'success'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-[#C84B31]/15 text-[#C84B31]'
                            }`}
                        >
                            {feedback.text}
                        </div>
                    )}

                    {/* Vue principale : grand tableau des affectations & révocations */}
                    {activeView === 'assignments' && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 shadow-xs space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h2 className="font-bold text-base text-[#1B1116]">
                                    Affectations &amp; contrôle de révocation ({filteredMemberships.length})
                                </h2>
                                <input
                                    type="search"
                                    value={membershipFilter}
                                    onChange={(e) => setMembershipFilter(e.target.value)}
                                    placeholder="Rechercher par mot-clé..."
                                    className={searchInputClass}
                                />
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead>
                                        <tr className="border-b border-[#1B1116]/10 text-xs uppercase text-[#1B1116]/60">
                                            <th className="py-3 pr-4">Utilisateur</th>
                                            <th className="py-3 pr-4">Entreprise</th>
                                            <th className="py-3 pr-4">Rôle</th>
                                            <th className="py-3 pr-4">Statut</th>
                                            <th className="py-3">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredMemberships.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={5}
                                                    className="py-8 text-center text-sm text-[#1B1116]/55"
                                                >
                                                    Aucune affectation correspondante.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredMemberships.map((m) => (
                                                <tr
                                                    key={m.id}
                                                    className="border-b border-[#1B1116]/5 hover:bg-[#FBF8F4]/60"
                                                >
                                                    <td className="py-3.5 pr-4">
                                                        <span className="font-medium">
                                                            {m.username}
                                                        </span>{' '}
                                                        <span className="text-xs text-[#1B1116]/60">
                                                            ({m.email})
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 pr-4 font-medium">
                                                        {m.company_name}
                                                    </td>
                                                    <td className="py-3.5 pr-4 font-mono text-xs">
                                                        {m.role_label || m.role}
                                                    </td>
                                                    <td className="py-3.5 pr-4">
                                                        <span
                                                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                                m.status === 'ACTIVE'
                                                                    ? 'bg-emerald-100 text-emerald-800'
                                                                    : 'bg-red-100 text-red-800'
                                                            }`}
                                                        >
                                                            {m.status === 'ACTIVE'
                                                                ? 'Actif'
                                                                : 'Inactif'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5">
                                                        {m.status === 'ACTIVE' ? (
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    setPendingRevokeMembership(m)
                                                                }
                                                                className="text-xs font-semibold text-[#C84B31] hover:underline cursor-pointer"
                                                            >
                                                                Révoquer
                                                            </button>
                                                        ) : (
                                                            <span className="text-xs text-[#1B1116]/45">
                                                                Inactif
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Vue secondaire : Liste des entreprises */}
                    {activeView === 'companies' && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h2 className="font-bold text-base text-[#1B1116]">
                                    Entreprises ({filteredCompanies.length})
                                </h2>
                                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                                    <input
                                        type="search"
                                        value={companyFilter}
                                        onChange={(e) => setCompanyFilter(e.target.value)}
                                        placeholder="Rechercher une entreprise..."
                                        className={searchInputClass}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFeedback(null);
                                            setShowCreateCompanyModal(true);
                                        }}
                                        className="px-3.5 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-xs font-semibold cursor-pointer"
                                    >
                                        + Créer une entreprise
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFeedback(null);
                                            setShowAssignModal(true);
                                        }}
                                        className="px-3.5 py-2 rounded-lg border border-[#C84B31] text-[#C84B31] hover:bg-[#C84B31]/8 text-xs font-semibold cursor-pointer"
                                    >
                                        Affecter un rôle
                                    </button>
                                </div>
                            </div>
                            {filteredCompanies.length === 0 ? (
                                <p className="text-sm text-[#1B1116]/55">
                                    Aucune entreprise correspondante.
                                </p>
                            ) : (
                                <ul className="space-y-2.5 text-sm">
                                    {filteredCompanies.map((c) => (
                                        <li
                                            key={c.id}
                                            className="flex items-center justify-between bg-[#FBF8F4] px-4 py-3 rounded-xl border border-[#1B1116]/5"
                                        >
                                            <span className="font-semibold">{c.name}</span>
                                            <span className="text-xs font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                                                {c.active_members_count ?? 0} actif(s)
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {/* Vue secondaire : Utilisateurs inscrits (Nom & Email uniquement) */}
                    {activeView === 'users' && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h2 className="font-bold text-base text-[#1B1116]">
                                    Utilisateurs inscrits ({filteredUsers.length})
                                </h2>
                                <input
                                    type="search"
                                    value={userFilter}
                                    onChange={(e) => setUserFilter(e.target.value)}
                                    placeholder="Rechercher par nom ou email..."
                                    className={searchInputClass}
                                />
                            </div>
                            {filteredUsers.length === 0 ? (
                                <p className="text-sm text-[#1B1116]/55">
                                    Aucun utilisateur correspondant.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead>
                                            <tr className="border-b border-[#1B1116]/10 text-xs uppercase text-[#1B1116]/60">
                                                <th className="py-2.5 pr-4">Nom</th>
                                                <th className="py-2.5">Email</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredUsers.map((u) => (
                                                <tr
                                                    key={u.id}
                                                    onClick={() => handleOpenUserDetail(u)}
                                                    onMouseMove={(e) =>
                                                        setUserTooltip({
                                                            x: e.clientX,
                                                            y: e.clientY,
                                                        })
                                                    }
                                                    onMouseLeave={() => setUserTooltip(null)}
                                                    className="border-b border-[#1B1116]/5 hover:bg-[#FBF8F4] cursor-pointer transition"
                                                >
                                                    <td className="py-3.5 pr-4 font-medium text-[#1B1116]">
                                                        {u.full_name || u.username}
                                                    </td>
                                                    <td className="py-3.5 text-[#1B1116]/75">
                                                        {u.email}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Vue détail utilisateur : entreprises & rôles sous forme de tableau */}
                    {activeView === 'userDetail' && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-bold text-base text-[#1B1116]">
                                        {selectedUser?.full_name || selectedUser?.username}
                                    </h2>
                                    <p className="text-xs text-[#1B1116]/65">
                                        {selectedUser?.email}
                                    </p>
                                </div>
                                <input
                                    type="search"
                                    value={userDetailFilter}
                                    onChange={(e) => setUserDetailFilter(e.target.value)}
                                    placeholder="Filtrer entreprise ou rôle..."
                                    className={searchInputClass}
                                />
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead>
                                        <tr className="border-b border-[#1B1116]/10 text-xs uppercase text-[#1B1116]/60">
                                            <th className="py-2.5 pr-4">Entreprise</th>
                                            <th className="py-2.5 pr-4">Rôle</th>
                                            <th className="py-2.5">Statut</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedUserMemberships.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={3}
                                                    className="py-8 text-center text-sm text-[#1B1116]/55"
                                                >
                                                    Aucune affectation pour cet utilisateur.
                                                </td>
                                            </tr>
                                        ) : (
                                            selectedUserMemberships.map((m, idx) => (
                                                <tr
                                                    key={m.id ?? `${m.company_name}-${idx}`}
                                                    className="border-b border-[#1B1116]/5"
                                                >
                                                    <td className="py-3 pr-4 font-medium">
                                                        {m.company_name}
                                                    </td>
                                                    <td className="py-3 pr-4 font-mono text-xs">
                                                        {m.role_label || m.role}
                                                    </td>
                                                    <td className="py-3">
                                                        <span
                                                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                                m.status === 'ACTIVE'
                                                                    ? 'bg-emerald-100 text-emerald-800'
                                                                    : 'bg-red-100 text-red-800'
                                                            }`}
                                                        >
                                                            {m.status === 'ACTIVE'
                                                                ? 'Actif'
                                                                : 'Inactif'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Vue secondaire : Historique dynamique */}
                    {activeView === 'history' && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="font-bold text-base text-[#1B1116]">
                                    Historique dynamique des affectations ({filteredHistory.length})
                                </h2>
                                <input
                                    type="search"
                                    value={historyFilter}
                                    onChange={(e) => setHistoryFilter(e.target.value)}
                                    placeholder="Filtrer par entreprise, utilisateur ou rôle..."
                                    className={searchInputClass}
                                />
                            </div>

                            {filteredHistory.length === 0 ? (
                                <p className="text-sm text-[#1B1116]/55">
                                    Aucun événement enregistré.
                                </p>
                            ) : (
                                <ul className="space-y-2 text-sm max-h-[32rem] overflow-y-auto pr-1">
                                    {filteredHistory.map((h) => (
                                        <li
                                            key={h.id}
                                            className="flex flex-wrap items-center justify-between gap-2 bg-[#FBF8F4] px-4 py-2.5 rounded-xl"
                                        >
                                            <span>
                                                <strong>{h.event_label || h.event_type}</strong> —{' '}
                                                {h.username} ({h.email}) →{' '}
                                                <strong>{h.company_name}</strong> ·{' '}
                                                <span className="font-mono text-xs">
                                                    {h.role_label || h.role}
                                                </span>
                                            </span>
                                            <span className="text-xs text-[#1B1116]/60">
                                                par {h.actor} ·{' '}
                                                {h.created_at
                                                    ? new Date(h.created_at).toLocaleString('fr-FR')
                                                    : ''}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </main>
            </div>

            {/* Info-bulle légère qui suit la souris sur Utilisateurs inscrits */}
            {userTooltip && (
                <div
                    role="tooltip"
                    style={{ left: userTooltip.x + 14, top: userTooltip.y + 14 }}
                    className="fixed z-60 pointer-events-none bg-[#FBF8F4] text-[#1B1116] border border-[#1B1116]/15 text-xs font-medium px-3 py-1.5 rounded-lg shadow-sm"
                >
                    Appuyer pour voir les rôles affectés à cet utilisateur
                </div>
            )}

            {/* Modale de confirmation de révocation */}
            {pendingRevokeMembership && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-revoke-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="modal-revoke-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Confirmer la révocation
                            </h2>
                            <button
                                type="button"
                                onClick={() => setPendingRevokeMembership(null)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <p className="text-sm text-[#1B1116]/80 leading-relaxed">
                            Êtes-vous sûr de vouloir révoquer l&apos;accès de{' '}
                            <strong>{pendingRevokeMembership.username}</strong> sur{' '}
                            <strong>{pendingRevokeMembership.company_name}</strong> ?
                        </p>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setPendingRevokeMembership(null)}
                                className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                Non
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={confirmRevoke}
                                className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                            >
                                {busy ? 'Révocation...' : 'Oui'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modale : Créer une entreprise */}
            {showCreateCompanyModal && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-create-company-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="modal-create-company-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Créer une entreprise
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowCreateCompanyModal(false)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form onSubmit={handleCreateCompany} className="space-y-4">
                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Nom de la nouvelle entreprise
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={companyName}
                                    onChange={(e) => setCompanyName(e.target.value)}
                                    placeholder="ex. StockFlow Cotonou"
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                />
                            </div>
                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateCompanyModal(false)}
                                    className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    {busy ? 'Création...' : 'Créer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modale : Affecter un rôle à un utilisateur */}
            {showAssignModal && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-assign-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="modal-assign-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Affecter un rôle à un utilisateur
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowAssignModal(false)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form onSubmit={handleAssignRole} className="space-y-3.5">
                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Utilisateur inscrit
                                </label>
                                <select
                                    value={assignForm.user_id}
                                    onChange={(e) =>
                                        setAssignForm((prev) => ({
                                            ...prev,
                                            user_id: e.target.value,
                                        }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm bg-white"
                                >
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.full_name} — {u.email}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Entreprise
                                </label>
                                <select
                                    value={assignForm.company_id}
                                    onChange={(e) =>
                                        setAssignForm((prev) => ({
                                            ...prev,
                                            company_id: e.target.value,
                                        }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm bg-white"
                                >
                                    {companies.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Rôle
                                </label>
                                <select
                                    value={assignForm.role}
                                    onChange={(e) =>
                                        setAssignForm((prev) => ({ ...prev, role: e.target.value }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm bg-white"
                                >
                                    {ROLES.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Motif (optionnel)
                                </label>
                                <input
                                    type="text"
                                    value={assignForm.reason}
                                    onChange={(e) =>
                                        setAssignForm((prev) => ({ ...prev, reason: e.target.value }))
                                    }
                                    placeholder="ex. Affectation initiale"
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAssignModal(false)}
                                    className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={busy || !users.length || !companies.length}
                                    className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    {busy ? 'Enregistrement...' : 'Affecter / Mettre à jour'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};