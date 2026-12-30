import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { RootConsoleSection } from './components/RootConsoleSection';
import { UserWorkspaceGate } from './components/UserWorkspaceGate';
import { RoleStockDashboard } from './components/RoleStockDashboard';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

function readCsrfToken() {
    const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

function extractCompanyId(membership) {
    if (!membership) return null;
    const raw = membership.company_id ?? membership.company?.id ?? null;
    return raw !== null && raw !== undefined && String(raw).trim() !== '' ? String(raw) : null;
}

function resolveSingleActiveMembership(list) {
    if (!Array.isArray(list)) return null;
    const activeOnes = list.filter(
        (m) => m?.status === 'ACTIVE' && extractCompanyId(m) && m?.role
    );
    return activeOnes.length === 1 ? activeOnes[0] : null;
}

function slugifySegment(value, fallback = 'default') {
    const cleaned = String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return cleaned || fallback;
}

function buildDashboardPath(membership) {
    const companyName =
        membership?.company_name ?? membership?.company?.name ?? 'entreprise';
    const roleName = membership?.role_label || membership?.role || 'membre';
    return `/dashboard/${slugifySegment(companyName, 'entreprise')}/${slugifySegment(roleName, 'membre')}`;
}

function buildWorkspacePath(user) {
    const rawName =
        user?.full_name ||
        [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
        user?.username ||
        'utilisateur';
    return `/workspace/${slugifySegment(rawName, 'utilisateur')}`;
}

function resolveAuthorizedRedirect(
    fromState,
    { user, memberships, activeMembership, isPendingWorkspace }
) {
    const workspacePath = buildWorkspacePath(user);
    const fallback = user?.is_root
        ? '/root'
        : isPendingWorkspace
          ? workspacePath
          : buildDashboardPath(activeMembership);

    const rawTarget =
        typeof fromState === 'string'
            ? fromState
            : fromState?.pathname
              ? `${fromState.pathname}${fromState.search || ''}`
              : '';

    if (!rawTarget.startsWith('/') || rawTarget.startsWith('//')) {
        return fallback;
    }

    const [pathname, search] = rawTarget.split('?');
    const querySuffix = search ? `?${search}` : '';

    if (pathname === '/' || pathname === '/login') {
        return fallback;
    }

    if (user?.is_root) {
        return pathname === '/root' ? `${pathname}${querySuffix}` : '/root';
    }

    if (pathname === '/root') {
        return fallback;
    }

    if (pathname === '/workspace' || pathname.startsWith('/workspace/')) {
        return `${workspacePath}${querySuffix}`;
    }

    if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
        if (isPendingWorkspace || !activeMembership) {
            return workspacePath;
        }

        const segments = pathname.split('/').filter(Boolean);
        const requestedCompanySlug = segments[1];
        const expectedCompanySlug = slugifySegment(
            activeMembership?.company_name ?? activeMembership?.company?.name ?? 'entreprise',
            'entreprise'
        );

        if (requestedCompanySlug && requestedCompanySlug !== expectedCompanySlug) {
            const matchingActive = (memberships || []).find(
                (m) =>
                    m?.status === 'ACTIVE' &&
                    slugifySegment(m?.company_name ?? m?.company?.name ?? 'entreprise', 'entreprise') ===
                        requestedCompanySlug
            );
            if (!matchingActive) {
                return buildDashboardPath(activeMembership);
            }
            return `${buildDashboardPath(matchingActive)}${querySuffix}`;
        }

        return `${pathname}${querySuffix}`;
    }

    return fallback;
}

function StockFlowRoutes() {
    const navigate = useNavigate();
    const location = useLocation();

    const [user, setUser] = useState(null);
    const [memberships, setMemberships] = useState([]);
    const [activeMembership, setActiveMembership] = useState(null);
    const [assignmentBanner, setAssignmentBanner] = useState('');
    const [revokedNotice, setRevokedNotice] = useState('');
    const [booting, setBooting] = useState(true);
    const [refreshingAccess, setRefreshingAccess] = useState(false);

    const userRef = useRef(null);
    const membershipsRef = useRef([]);
    const activeCompanyIdRef = useRef(null);
    const activeMembershipRef = useRef(null);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    useEffect(() => {
        membershipsRef.current = memberships;
    }, [memberships]);

    const syncActiveCompany = useCallback((membership) => {
        activeMembershipRef.current = membership || null;
        activeCompanyIdRef.current = extractCompanyId(membership);
    }, []);

    useEffect(() => {
        syncActiveCompany(activeMembership);
    }, [activeMembership, syncActiveCompany]);

    const handleRevokedResponse = useCallback(
        (detailText) => {
            syncActiveCompany(null);
            setActiveMembership(null);
            setAssignmentBanner('');
            setRevokedNotice(
                detailText ||
                    'Votre accès a été révoqué : votre statut est désormais inactif et vous ne pouvez plus effectuer d’actions.'
            );
            navigate(buildWorkspacePath(userRef.current), { replace: true });
        },
        [navigate, syncActiveCompany]
    );

    const apiRequest = useCallback(
        async (path, options = {}) => {
            const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
            const method = (options.method || 'GET').toUpperCase();
            const headers = {
                'Content-Type': 'application/json',
                ...(options.headers || {}),
            };

            const hasCsrfHeader = Object.keys(headers).some(
                (k) => k.toLowerCase() === 'x-csrftoken'
            );
            if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && !hasCsrfHeader) {
                const csrf = readCsrfToken();
                if (csrf) {
                    headers['X-CSRFToken'] = csrf;
                }
            }

            const hasCompanyHeader = Object.keys(headers).some(
                (k) => k.toLowerCase() === 'x-company-id'
            );
            const resolvedCompanyId =
                activeCompanyIdRef.current ?? extractCompanyId(activeMembershipRef.current);

            if (resolvedCompanyId && !hasCompanyHeader) {
                headers['X-Company-Id'] = String(resolvedCompanyId);
            }

            const response = await fetch(url, {
                credentials: 'include',
                ...options,
                method,
                headers,
            });

            let payload = null;
            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                payload = await response.json().catch(() => null);
            }

            if (response.status === 403 && payload?.code === 'MEMBERSHIP_REVOKED') {
                handleRevokedResponse(payload?.detail);
                throw new Error(payload?.detail || 'Accès révoqué.');
            }

            if (!response.ok) {
                const message =
                    payload?.detail ||
                    payload?.error ||
                    `Erreur HTTP ${response.status}`;
                const err = new Error(message);
                err.status = response.status;
                err.code = payload?.code;
                err.payload = payload;
                throw err;
            }

            return payload;
        },
        [handleRevokedResponse]
    );

    const loadSessionAndMemberships = useCallback(async () => {
        setRefreshingAccess(true);
        try {
            const me = await apiRequest('/auth/me/');
            userRef.current = me;
            setUser(me);

            if (me?.is_root) {
                membershipsRef.current = [];
                setMemberships([]);
                syncActiveCompany(null);
                setActiveMembership(null);
                setAssignmentBanner('');
                return;
            }

            const list = Array.isArray(me?.companies)
                ? me.companies
                : await apiRequest('/organizations/my-memberships/');

            membershipsRef.current = list;
            setMemberships(list);

            const singleActive = resolveSingleActiveMembership(list);

            setActiveMembership((current) => {
                if (singleActive) {
                    syncActiveCompany(singleActive);
                    return singleActive;
                }

                if (!current) return null;
                const currentId = extractCompanyId(current);
                const fresh = list.find((m) => extractCompanyId(m) === currentId);
                if (!fresh || fresh.status !== 'ACTIVE') {
                    syncActiveCompany(null);
                    setAssignmentBanner('');
                    setRevokedNotice(
                        'Votre accès à cette entreprise est désormais inactif (révoqué).'
                    );
                    return null;
                }
                syncActiveCompany(fresh);
                return fresh;
            });
        } catch (err) {
            if (err?.status === 401 || (err?.status === 403 && !userRef.current)) {
                userRef.current = null;
                membershipsRef.current = [];
                setUser(null);
                setMemberships([]);
                syncActiveCompany(null);
                setActiveMembership(null);
                setAssignmentBanner('');
            }
        } finally {
            setBooting(false);
            setRefreshingAccess(false);
        }
    }, [apiRequest, syncActiveCompany]);

    useEffect(() => {
        loadSessionAndMemberships();
    }, [loadSessionAndMemberships]);

    const handleAuthenticated = async (authPayload) => {
        setRevokedNotice('');
        setAssignmentBanner('');
        let nextMembership = null;
        let nextMemberships = [];

        if (authPayload?.id) {
            nextMemberships = Array.isArray(authPayload.companies) ? authPayload.companies : [];
            nextMembership = resolveSingleActiveMembership(nextMemberships);
            userRef.current = authPayload;
            membershipsRef.current = nextMemberships;
            setUser(authPayload);
            setMemberships(nextMemberships);
            syncActiveCompany(nextMembership);
            setActiveMembership(nextMembership);
            setBooting(false);
        } else {
            syncActiveCompany(null);
            setActiveMembership(null);
        }

        await loadSessionAndMemberships();

        const resolvedUser = userRef.current || authPayload;
        const resolvedMemberships = membershipsRef.current.length
            ? membershipsRef.current
            : nextMemberships;
        const resolvedMembership = activeMembershipRef.current ?? nextMembership;
        const pending = !resolvedMembership || resolvedMembership.status !== 'ACTIVE';

        const target = resolveAuthorizedRedirect(location.state?.from, {
            user: resolvedUser,
            memberships: resolvedMemberships,
            activeMembership: resolvedMembership,
            isPendingWorkspace: pending,
        });

        navigate(target, { replace: true });
    };

    const handleSelectCompany = (membership) => {
        if (membership?.status !== 'ACTIVE') {
            handleRevokedResponse('Ce statut est inactif : sélection impossible.');
            return;
        }
        setRevokedNotice('');
        syncActiveCompany(membership);
        setActiveMembership(membership);
        const companyName =
            membership?.company_name ?? membership?.company?.name ?? 'votre entreprise';
        const roleLabel = membership?.role_label || membership?.role;
        setAssignmentBanner(
            `Affectation active : ${companyName} — rôle ${roleLabel} (statut Actif).`
        );
        navigate(buildDashboardPath(membership), { replace: true });
    };

    const handleLogout = async () => {
        try {
            await apiRequest('/auth/logout/', { method: 'POST' });
        } catch {
            // Ignore si déjà déconnecté
        } finally {
            userRef.current = null;
            membershipsRef.current = [];
            setUser(null);
            setMemberships([]);
            syncActiveCompany(null);
            setActiveMembership(null);
            setAssignmentBanner('');
            setRevokedNotice('');
            navigate('/login', { replace: true });
        }
    };

    const handleSwitchCompany = () => {
        syncActiveCompany(null);
        setActiveMembership(null);
        setAssignmentBanner('');
        navigate(buildWorkspacePath(userRef.current), { replace: true });
    };

    if (booting) {
        return (
            <div className="min-h-screen bg-[#FBF8F4] text-[#1B1116] flex items-center justify-center text-sm">
                Chargement de la session StockFlow...
            </div>
        );
    }

    const activeCompanyId = extractCompanyId(activeMembership);
    const activeMembershipsCount = memberships.filter(
        (m) => m?.status === 'ACTIVE' && extractCompanyId(m) && m?.role
    ).length;
    const isPendingWorkspace = !activeMembership || activeMembership.status !== 'ACTIVE';

    const workspacePath = buildWorkspacePath(user);
    const dashboardPath = activeMembership ? buildDashboardPath(activeMembership) : workspacePath;
    const defaultAuthenticatedPath = user?.is_root
        ? '/root'
        : isPendingWorkspace
          ? workspacePath
          : dashboardPath;

    const workspaceElement = !user ? (
        <Navigate to="/login" state={{ from: location }} replace />
    ) : user.is_root ? (
        <Navigate to="/root" replace />
    ) : (
        <UserWorkspaceGate
            user={user}
            memberships={memberships}
            activeCompanyId={activeCompanyId}
            revokedNotice={revokedNotice}
            onSelectCompany={handleSelectCompany}
            onRefresh={loadSessionAndMemberships}
            onLogout={handleLogout}
            loading={refreshingAccess}
        />
    );

    const dashboardElement = !user ? (
        <Navigate to="/login" state={{ from: location }} replace />
    ) : user.is_root ? (
        <Navigate to="/root" replace />
    ) : isPendingWorkspace ? (
        <Navigate to={workspacePath} replace />
    ) : (
        <RoleStockDashboard
            apiRequest={apiRequest}
            activeMembership={activeMembership}
            assignmentBanner={assignmentBanner}
            onDismissBanner={() => setAssignmentBanner('')}
            onSwitchCompany={
                activeMembershipsCount > 1 ? handleSwitchCompany : undefined
            }
            onLogout={handleLogout}
            user={user}
        />
    );

    return (
        <Routes>
            <Route
                path="/"
                element={<Navigate to={user ? defaultAuthenticatedPath : '/login'} replace />}
            />
            <Route
                path="/login"
                element={
                    user ? (
                        <Navigate to={defaultAuthenticatedPath} replace />
                    ) : (
                        <LoginPage apiRequest={apiRequest} onAuthenticated={handleAuthenticated} />
                    )
                }
            />
            <Route
                path="/root"
                element={
                    !user ? (
                        <Navigate to="/login" state={{ from: location }} replace />
                    ) : !user.is_root ? (
                        <Navigate to={isPendingWorkspace ? workspacePath : dashboardPath} replace />
                    ) : (
                        <RootConsoleSection
                            apiRequest={apiRequest}
                            onDataChanged={loadSessionAndMemberships}
                            user={user}
                            onLogout={handleLogout}
                        />
                    )
                }
            />
            <Route
                path="/workspace"
                element={
                    !user ? (
                        <Navigate to="/login" state={{ from: location }} replace />
                    ) : user.is_root ? (
                        <Navigate to="/root" replace />
                    ) : (
                        <Navigate to={workspacePath} replace />
                    )
                }
            />
            <Route path="/workspace/:userSlug" element={workspaceElement} />
            <Route
                path="/dashboard"
                element={
                    !user ? (
                        <Navigate to="/login" state={{ from: location }} replace />
                    ) : user.is_root ? (
                        <Navigate to="/root" replace />
                    ) : isPendingWorkspace ? (
                        <Navigate to={workspacePath} replace />
                    ) : (
                        <Navigate to={dashboardPath} replace />
                    )
                }
            />
            <Route path="/dashboard/:companySlug/:roleSlug" element={dashboardElement} />
            <Route
                path="*"
                element={<Navigate to={user ? defaultAuthenticatedPath : '/login'} replace />}
            />
        </Routes>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <StockFlowRoutes />
        </BrowserRouter>
    );
}