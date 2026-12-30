import React, { useCallback, useEffect, useMemo, useState } from 'react';

const ROLE_META = {
    CATEGORY_MANAGER: {
        label: 'Category Manager',
        primaryTab: 'categories',
        canManageCategories: true,
        canManageProducts: false,
        canCreateMovements: false,
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    },
    PRODUCT_MANAGER: {
        label: 'Product Manager',
        primaryTab: 'products',
        canManageCategories: false,
        canManageProducts: true,
        canCreateMovements: false,
        badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    },
    MOVEMENT_MANAGER: {
        label: 'Movement Manager',
        primaryTab: 'movements',
        canManageCategories: false,
        canManageProducts: false,
        canCreateMovements: true,
        badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    },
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

function formatFcfa(value) {
    return `${Number(value || 0).toLocaleString('fr-FR')} FCFA`;
}

function getProductStock(product) {
    const raw = product?.stock_quantity ?? product?.quantity ?? product?.stock ?? 0;
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
}

function getProductPrice(product) {
    const raw = product?.unit_price ?? product?.price ?? 0;
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Sélecteur d'entreprise post-connexion (liste centrée scrollable, sans cartes).
 */
export const CompanyRoleSelector = ({
    memberships = [],
    activeCompanyId,
    onSelectMembership,
    onLogout,
    user,
}) => {
    const [search, setSearch] = useState('');

    const filteredMemberships = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return memberships;
        return memberships.filter((m) => {
            const cName = m?.company_name ?? m?.company?.name ?? '';
            const rLabel = ROLE_META[m?.role]?.label ?? m?.role_label ?? m?.role ?? '';
            return [cName, rLabel].some((v) => String(v).toLowerCase().includes(q));
        });
    }, [memberships, search]);

    const displayName = user?.full_name || user?.username || 'Utilisateur';

    return (
        <div className="h-screen overflow-hidden bg-[#FBF8F4] text-[#1B1116] flex flex-col">
            <header className="bg-white border-b border-[#1B1116]/10 px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
                <span className="font-extrabold tracking-tight text-lg text-[#C84B31]">
                    StockFlow
                </span>
                <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-[#1B1116]/70 hidden sm:inline">
                        {displayName}
                    </span>
                    {typeof onLogout === 'function' && (
                        <button
                            type="button"
                            onClick={onLogout}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                        >
                            <LogoutIcon />
                            <span>Se déconnecter</span>
                        </button>
                    )}
                </div>
            </header>

            <main className="flex-1 min-h-0 flex flex-col items-center justify-center p-6">
                <div className="w-full max-w-2xl flex flex-col max-h-full bg-white rounded-2xl border border-[#1B1116]/10 shadow-xs overflow-hidden">
                    <div className="px-6 py-5 border-b border-[#1B1116]/10 space-y-3 shrink-0">
                        <div>
                            <h1 className="text-xl font-extrabold tracking-tight text-[#1B1116]">
                                Choisir une entreprise et un rôle
                            </h1>
                            <p className="text-xs text-[#1B1116]/60 mt-1">
                                Sélectionnez l&apos;espace de travail à ouvrir.
                            </p>
                        </div>

                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Rechercher une entreprise ou un rôle..."
                            className="w-full border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm bg-[#FBF8F4]/60 focus:bg-white focus:outline-none focus:border-[#C84B31]"
                        />
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto">
                        {filteredMemberships.length === 0 ? (
                            <p className="py-10 text-center text-sm text-[#1B1116]/55">
                                Aucune entreprise trouvée.
                            </p>
                        ) : (
                            <ul className="divide-y divide-[#1B1116]/10">
                                {filteredMemberships.map((m, idx) => {
                                    const cId = m?.company_id ?? m?.company?.id ?? idx;
                                    const cName =
                                        m?.company_name ?? m?.company?.name ?? `Entreprise #${cId}`;
                                    const roleKey = m?.role;
                                    const meta = ROLE_META[roleKey];
                                    const roleLabel = meta?.label ?? m?.role_label ?? roleKey;
                                    const isCurrent =
                                        activeCompanyId !== undefined &&
                                        String(activeCompanyId) === String(cId);

                                    return (
                                        <li key={`${cId}-${roleKey}-${idx}`}>
                                            <button
                                                type="button"
                                                onClick={() => onSelectMembership?.(m)}
                                                className={`w-full text-left px-6 py-4 flex items-center justify-between gap-4 transition cursor-pointer ${
                                                    isCurrent
                                                        ? 'bg-[#C84B31]/10'
                                                        : 'bg-white hover:bg-[#FBF8F4]'
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <p className="font-bold text-sm text-[#1B1116] truncate">
                                                        {cName}
                                                    </p>
                                                    <p className="text-xs text-[#1B1116]/60 mt-0.5">
                                                        {roleLabel}
                                                    </p>
                                                </div>

                                                <span
                                                    className={`px-3 py-1 rounded-full text-xs font-semibold border shrink-0 ${
                                                        meta?.badgeClass ||
                                                        'bg-[#FBF8F4] text-[#1B1116]/75 border-[#1B1116]/15'
                                                    }`}
                                                >
                                                    {roleLabel}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};

export const RoleStockDashboard = ({
    apiRequest,
    activeMembership,
    assignmentBanner,
    onDismissBanner,
    onSwitchCompany,
    onLogout,
    user,
}) => {
    const companyId = activeMembership?.company_id ?? activeMembership?.company?.id;
    const companyName =
        activeMembership?.company_name ?? activeMembership?.company?.name ?? `Entreprise #${companyId}`;
    const role = activeMembership?.role;
    const isMovementManager = role === 'MOVEMENT_MANAGER';
    const isCategoryManager = role === 'CATEGORY_MANAGER';
    const isProductManager = role === 'PRODUCT_MANAGER';
    const caps = ROLE_META[role] || {
        label: activeMembership?.role_label || role,
        primaryTab: 'home',
        canManageCategories: false,
        canManageProducts: false,
        canCreateMovements: false,
        badgeClass: 'bg-[#C84B31]/12 text-[#C84B31] border-[#C84B31]/30',
    };

    // 'home' | 'categories' | 'products' | 'movements' | 'readonly_categories' | 'readonly_products' | 'readonly_movements'
    const [activeTab, setActiveTab] = useState('home');
    const [desktopCollapsed, setDesktopCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [movements, setMovements] = useState([]);
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState(null);

    // Modales pour le gestionnaire de catégories
    const [isCreateCategoryModalOpen, setIsCreateCategoryModalOpen] = useState(false);
    const [categoryNameInput, setCategoryNameInput] = useState('');
    const [categoryToEdit, setCategoryToEdit] = useState(null);
    const [editCategoryForm, setEditCategoryForm] = useState({ name: '', description: '' });
    const [categoryToDelete, setCategoryToDelete] = useState(null);

    // Modales pour le gestionnaire de produits
    const [isCreateProductModalOpen, setIsCreateProductModalOpen] = useState(false);
    const [productToEdit, setProductToEdit] = useState(null);
    const [editProductForm, setEditProductForm] = useState({
        name: '',
        sku: '',
        unit_price: '0.00',
        category: '',
    });
    const [productToDelete, setProductToDelete] = useState(null);

    // Parcours guidé en 2 pages centrales pour le gestionnaire de mouvements :
    // movementFlow: null | { mode: 'IN' | 'OUT', step: 'category' | 'product' }
    const [movementFlow, setMovementFlow] = useState(null);
    const [movementCategorySearch, setMovementCategorySearch] = useState('');
    const [movementProductSearch, setMovementProductSearch] = useState('');
    const [selectedCategoryId, setSelectedCategoryId] = useState(null);
    const [selectedProductId, setSelectedProductId] = useState(null);

    const [productForm, setProductForm] = useState({
        name: '',
        category: '',
        sku: '',
        unit_price: '0.00',
    });
    const [movementForm, setMovementForm] = useState({
        quantity: 1,
        note: '',
    });

    const displayName = user?.full_name || user?.username || 'Utilisateur';
    const initial = useMemo(() => {
        const trimmed = String(displayName).trim();
        return trimmed ? trimmed.charAt(0).toUpperCase() : 'U';
    }, [displayName]);

    const categoryById = useMemo(() => {
        const map = new Map();
        categories.forEach((c) => {
            map.set(String(c.id), c);
        });
        return map;
    }, [categories]);

    const productById = useMemo(() => {
        const map = new Map();
        products.forEach((p) => {
            map.set(String(p.id), p);
        });
        return map;
    }, [products]);

    const productsByCategoryId = useMemo(() => {
        const map = new Map();
        products.forEach((p) => {
            const catId = p.category ?? p.category_id;
            const key = catId !== null && catId !== undefined ? String(catId) : 'uncategorized';
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(p);
        });
        return map;
    }, [products]);

    const montantStockTotal = useMemo(() => {
        return products.reduce((total, p) => {
            return total + getProductStock(p) * getProductPrice(p);
        }, 0);
    }, [products]);

    const categoryDistribution = useMemo(() => {
        const rows = categories.map((cat) => {
            const items = productsByCategoryId.get(String(cat.id)) || [];
            const value = items.reduce(
                (sum, p) => sum + getProductStock(p) * getProductPrice(p),
                0
            );
            const units = items.reduce((sum, p) => sum + getProductStock(p), 0);
            return {
                id: cat.id,
                name: cat.name,
                count: items.length,
                units,
                value,
            };
        });

        const uncategorized = productsByCategoryId.get('uncategorized') || [];
        if (uncategorized.length > 0) {
            rows.push({
                id: 'uncategorized',
                name: 'Sans catégorie',
                count: uncategorized.length,
                units: uncategorized.reduce((sum, p) => sum + getProductStock(p), 0),
                value: uncategorized.reduce(
                    (sum, p) => sum + getProductStock(p) * getProductPrice(p),
                    0
                ),
            });
        }

        const maxVal = Math.max(1, ...rows.map((r) => r.value));
        return rows.map((r) => ({
            ...r,
            percent: Math.round((r.value / maxVal) * 100),
        }));
    }, [categories, productsByCategoryId]);

    const filteredMovementCategories = useMemo(() => {
        const q = movementCategorySearch.trim().toLowerCase();
        if (!q) return categories;
        return categories.filter((c) =>
            [c.name, c.description]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(q))
        );
    }, [categories, movementCategorySearch]);

    const filteredMovementProducts = useMemo(() => {
        if (!selectedCategoryId) return [];
        const items = productsByCategoryId.get(String(selectedCategoryId)) || [];
        const q = movementProductSearch.trim().toLowerCase();
        if (!q) return items;
        return items.filter((p) =>
            [p.name, p.sku]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(q))
        );
    }, [productsByCategoryId, selectedCategoryId, movementProductSearch]);

    const selectedCategory = selectedCategoryId ? categoryById.get(String(selectedCategoryId)) : null;
    const selectedProduct = selectedProductId ? productById.get(String(selectedProductId)) : null;

    const getMovementAmount = useCallback(
        (m) => {
            const product = productById.get(String(m?.product));
            const qty = Number(m?.quantity) || 0;
            if (product) {
                return qty * getProductPrice(product);
            }
            if (m?.amount !== undefined && m?.amount !== null && !Number.isNaN(Number(m.amount))) {
                return Number(m.amount);
            }
            return 0;
        },
        [productById]
    );

    const loadSharedData = useCallback(async () => {
        if (!companyId) return;
        try {
            const headers = { 'X-Company-Id': String(companyId) };
            const [cats, prods, movs] = await Promise.all([
                apiRequest('/inventory/categories/', { headers }),
                apiRequest('/inventory/products/', { headers }),
                apiRequest('/inventory/movements/', { headers }),
            ]);

            const catList = Array.isArray(cats) ? cats : cats?.results || [];
            const prodList = Array.isArray(prods) ? prods : prods?.results || [];
            const movList = Array.isArray(movs) ? movs : movs?.results || [];

            setCategories(catList);
            setProducts(prodList);
            setMovements(movList);

            setProductForm((prev) => ({
                ...prev,
                category: prev.category || (catList[0] ? String(catList[0].id) : ''),
            }));

            setSelectedCategoryId((prev) => {
                if (prev && catList.some((c) => String(c.id) === String(prev))) return prev;
                return catList[0] ? String(catList[0].id) : null;
            });
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err?.message || 'Impossible de charger les données de l’entreprise.',
            });
        }
    }, [apiRequest, companyId]);

    useEffect(() => {
        setActiveTab('home');
        setIsCreateCategoryModalOpen(false);
        setCategoryNameInput('');
        setCategoryToEdit(null);
        setCategoryToDelete(null);
        setIsCreateProductModalOpen(false);
        setProductToEdit(null);
        setProductToDelete(null);
        setMovementFlow(null);
        setMovementCategorySearch('');
        setMovementProductSearch('');
        setSelectedCategoryId(null);
        setSelectedProductId(null);
    }, [companyId]);

    useEffect(() => {
        loadSharedData();
    }, [loadSharedData]);

    const companyHeaders = { 'X-Company-Id': String(companyId) };

    const isCardOwnedByRole = (cardKey) => {
        if (cardKey === 'categories') return caps.canManageCategories;
        if (cardKey === 'products') return caps.canManageProducts;
        if (cardKey === 'movements') return caps.canCreateMovements;
        return false;
    };

    const handleHomeCardClick = (cardKey) => {
        setFeedback(null);
        setMovementFlow(null);
        if (isCardOwnedByRole(cardKey)) {
            setActiveTab(cardKey);
            return;
        }
        setActiveTab(`readonly_${cardKey}`);
    };

    const handleCreateCategory = async (e) => {
        e.preventDefault();
        if (!caps.canManageCategories || !categoryNameInput.trim()) return;
        setBusy(true);
        setFeedback(null);
        try {
            await apiRequest('/inventory/categories/', {
                method: 'POST',
                headers: companyHeaders,
                body: JSON.stringify({
                    name: categoryNameInput.trim(),
                }),
            });
            setCategoryNameInput('');
            setIsCreateCategoryModalOpen(false);
            await loadSharedData();
            setFeedback({ type: 'success', text: 'Catégorie ajoutée.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err?.message || 'Action refusée.' });
        } finally {
            setBusy(false);
        }
    };

    const openEditCategoryModal = (category) => {
        setCategoryToEdit(category);
        setEditCategoryForm({
            name: category.name || '',
            description: category.description || '',
        });
    };

    const handleConfirmEditCategory = async (e) => {
        e.preventDefault();
        if (!caps.canManageCategories || !categoryToEdit || !editCategoryForm.name.trim()) return;
        setBusy(true);
        setFeedback(null);
        const payload = {
            name: editCategoryForm.name.trim(),
            description: editCategoryForm.description.trim(),
        };
        try {
            try {
                await apiRequest(`/inventory/categories/${categoryToEdit.id}/`, {
                    method: 'PATCH',
                    headers: companyHeaders,
                    body: JSON.stringify(payload),
                });
            } catch (patchErr) {
                if (patchErr?.status === 405) {
                    await apiRequest(`/inventory/categories/${categoryToEdit.id}/`, {
                        method: 'PUT',
                        headers: companyHeaders,
                        body: JSON.stringify(payload),
                    });
                } else {
                    throw patchErr;
                }
            }
            setCategoryToEdit(null);
            await loadSharedData();
            setFeedback({ type: 'success', text: 'Catégorie modifiée.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err?.message || 'Modification refusée.' });
        } finally {
            setBusy(false);
        }
    };

    const openCreateProductModal = () => {
        setProductForm((prev) => ({
            name: '',
            sku: '',
            unit_price: '0.00',
            category: prev.category || (categories[0] ? String(categories[0].id) : ''),
        }));
        setIsCreateProductModalOpen(true);
    };

    const handleCreateProduct = async (e) => {
        e.preventDefault();
        if (!caps.canManageProducts || !productForm.name.trim()) return;
        setBusy(true);
        setFeedback(null);
        try {
            const rawPrice = String(productForm.unit_price ?? '0').replace(',', '.').trim();
            const payload = {
                name: productForm.name.trim(),
                unit_price: rawPrice || '0.00',
            };
            if (productForm.category) {
                payload.category = Number(productForm.category);
            }
            if (productForm.sku?.trim()) {
                payload.sku = productForm.sku.trim();
            }

            await apiRequest('/inventory/products/', {
                method: 'POST',
                headers: companyHeaders,
                body: JSON.stringify(payload),
            });
            setProductForm((prev) => ({ ...prev, name: '', sku: '', unit_price: '0.00' }));
            setIsCreateProductModalOpen(false);
            await loadSharedData();
            setFeedback({ type: 'success', text: 'Produit ajouté.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err?.message || 'Action refusée.' });
        } finally {
            setBusy(false);
        }
    };

    const openEditProductModal = (product) => {
        setProductToEdit(product);
        setEditProductForm({
            name: product.name || '',
            sku: product.sku || '',
            unit_price: String(product.unit_price ?? product.price ?? '0.00'),
            category:
                product.category !== null && product.category !== undefined
                    ? String(product.category)
                    : '',
        });
    };

    const handleConfirmEditProduct = async (e) => {
        e.preventDefault();
        if (!caps.canManageProducts || !productToEdit || !editProductForm.name.trim()) return;
        setBusy(true);
        setFeedback(null);
        const rawPrice = String(editProductForm.unit_price ?? '0').replace(',', '.').trim();
        const payload = {
            name: editProductForm.name.trim(),
            unit_price: rawPrice || '0.00',
            sku: editProductForm.sku?.trim() ? editProductForm.sku.trim() : null,
            category: editProductForm.category ? Number(editProductForm.category) : null,
        };
        try {
            try {
                await apiRequest(`/inventory/products/${productToEdit.id}/`, {
                    method: 'PATCH',
                    headers: companyHeaders,
                    body: JSON.stringify(payload),
                });
            } catch (patchErr) {
                if (patchErr?.status === 405) {
                    await apiRequest(`/inventory/products/${productToEdit.id}/`, {
                        method: 'PUT',
                        headers: companyHeaders,
                        body: JSON.stringify(payload),
                    });
                } else {
                    throw patchErr;
                }
            }
            setProductToEdit(null);
            await loadSharedData();
            setFeedback({ type: 'success', text: 'Produit modifié.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err?.message || 'Modification refusée.' });
        } finally {
            setBusy(false);
        }
    };

    const startMovementFlow = (mode) => {
        setFeedback(null);
        setMovementCategorySearch('');
        setMovementProductSearch('');
        const firstCategory = categories[0] ? String(categories[0].id) : null;
        setSelectedCategoryId((prev) =>
            prev && categories.some((c) => String(c.id) === String(prev)) ? prev : firstCategory
        );
        setSelectedProductId(null);
        setMovementForm({ quantity: 1, note: '' });
        setMovementFlow({ mode, step: 'category' });
    };

    const handleValidateCategorySelection = (e) => {
        e.preventDefault();
        if (!selectedCategoryId) return;
        const catProducts = productsByCategoryId.get(String(selectedCategoryId)) || [];
        setSelectedProductId(catProducts[0] ? String(catProducts[0].id) : null);
        setMovementProductSearch('');
        setMovementFlow((prev) => (prev ? { ...prev, step: 'product' } : null));
    };

    const handleValidateMovementFlow = async (e) => {
        e.preventDefault();
        if (!caps.canCreateMovements || !movementFlow || !selectedProductId) return;
        setBusy(true);
        setFeedback(null);
        try {
            const qty = Math.max(1, Math.floor(Number(movementForm.quantity) || 1));
            await apiRequest('/inventory/movements/', {
                method: 'POST',
                headers: companyHeaders,
                body: JSON.stringify({
                    product: Number(selectedProductId),
                    movement_type: movementFlow.mode,
                    quantity: qty,
                    note:
                        movementForm.note.trim() ||
                        (movementFlow.mode === 'IN' ? 'Entrée de stock' : 'Sortie de stock'),
                }),
            });
            const modeUsed = movementFlow.mode;
            setMovementForm({ quantity: 1, note: '' });
            setMovementFlow(null);
            await loadSharedData();
            setFeedback({
                type: 'success',
                text:
                    modeUsed === 'IN'
                        ? 'Entrée enregistrée. Stock restant et montant synchronisés.'
                        : 'Sortie enregistrée. Stock restant et montant synchronisés.',
            });
        } catch (err) {
            setFeedback({ type: 'error', text: err?.message || 'Action refusée.' });
        } finally {
            setBusy(false);
        }
    };

    const handleConfirmDeleteCategory = async () => {
        if (!caps.canManageCategories || !categoryToDelete) return;
        setBusy(true);
        setFeedback(null);
        try {
            await apiRequest(`/inventory/categories/${categoryToDelete.id}/`, {
                method: 'DELETE',
                headers: companyHeaders,
            });
            setCategoryToDelete(null);
            await loadSharedData();
            setFeedback({ type: 'success', text: 'Catégorie supprimée.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err?.message || 'Suppression refusée.' });
        } finally {
            setBusy(false);
        }
    };

    const handleConfirmDeleteProduct = async () => {
        if (!caps.canManageProducts || !productToDelete) return;
        setBusy(true);
        setFeedback(null);
        try {
            await apiRequest(`/inventory/products/${productToDelete.id}/`, {
                method: 'DELETE',
                headers: companyHeaders,
            });
            setProductToDelete(null);
            await loadSharedData();
            setFeedback({ type: 'success', text: 'Produit supprimé.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err?.message || 'Suppression refusée.' });
        } finally {
            setBusy(false);
        }
    };

    const navItemClass = (isActive) =>
        `w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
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

                <nav aria-label="Navigation inventaire" className="space-y-1.5">
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('home');
                            setMovementFlow(null);
                            setMobileOpen(false);
                        }}
                        className={navItemClass(activeTab === 'home')}
                    >
                        Accueil
                    </button>

                    {isMovementManager ? (
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('movements');
                                setMovementFlow(null);
                                setMobileOpen(false);
                            }}
                            className={navItemClass(
                                activeTab === 'movements' || activeTab === 'readonly_movements'
                            )}
                        >
                            Mouvements ({movements.length})
                        </button>
                    ) : isCategoryManager ? (
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('categories');
                                setMobileOpen(false);
                            }}
                            className={navItemClass(
                                activeTab === 'categories' || activeTab === 'readonly_categories'
                            )}
                        >
                            Catégories ({categories.length})
                        </button>
                    ) : isProductManager ? (
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('products');
                                setMobileOpen(false);
                            }}
                            className={navItemClass(
                                activeTab === 'products' || activeTab === 'readonly_products'
                            )}
                        >
                            Produits ({products.length})
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTab('categories');
                                    setMobileOpen(false);
                                }}
                                className={navItemClass(activeTab === 'categories')}
                            >
                                Catégories ({categories.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTab('products');
                                    setMobileOpen(false);
                                }}
                                className={navItemClass(activeTab === 'products')}
                            >
                                Produits ({products.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTab('movements');
                                    setMobileOpen(false);
                                }}
                                className={navItemClass(activeTab === 'movements')}
                            >
                                Mouvements ({movements.length})
                            </button>
                        </>
                    )}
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

    const isReadOnlyTab = activeTab.startsWith('readonly_');

    return (
        <div className="h-screen overflow-hidden bg-[#FBF8F4] text-[#1B1116] flex flex-col">
            {/* Navbar blanche */}
            <header className="bg-white text-[#1B1116] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1116]/10 shrink-0 z-30">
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

                <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-3.5 py-1.5 rounded-xl text-sm font-extrabold bg-[#C84B31]/12 text-[#C84B31] border border-[#C84B31]/25">
                        {companyName}
                    </span>
                    <span
                        className={`px-3.5 py-1.5 rounded-xl text-sm font-extrabold border ${caps.badgeClass}`}
                    >
                        {caps.label}
                    </span>
                    {typeof onSwitchCompany === 'function' && (
                        <button
                            type="button"
                            onClick={onSwitchCompany}
                            className="px-3 py-1.5 rounded-xl border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                        >
                            Changer d&apos;entreprise
                        </button>
                    )}
                </div>
            </header>

            <div className="flex-1 flex min-h-0 overflow-hidden">
                {!desktopCollapsed && (
                    <div className="hidden md:block shrink-0 h-full overflow-y-auto">{sidebarBody}</div>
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
                    {assignmentBanner && (
                        <div
                            role="status"
                            className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-emerald-100 text-emerald-950 text-sm font-medium"
                        >
                            <span>{assignmentBanner}</span>
                            {onDismissBanner && (
                                <button
                                    type="button"
                                    onClick={onDismissBanner}
                                    className="text-xs font-bold underline cursor-pointer"
                                >
                                    Fermer
                                </button>
                            )}
                        </div>
                    )}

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

                    {/* Dashboard commun (statistiques uniquement, sans flux) */}
                    {activeTab === 'home' && (
                        <div className="space-y-6">
                            <div>
                                <h1 className="text-2xl font-extrabold tracking-tight text-[#1B1116]">
                                    Tableau de bord
                                </h1>
                                <p className="text-sm text-[#1B1116]/60 mt-1">
                                    Vue statistique partagée de l&apos;entreprise {companyName}.
                                </p>
                            </div>

                            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                <button
                                    type="button"
                                    onClick={() => handleHomeCardClick('categories')}
                                    className="text-left bg-white p-5 rounded-2xl border border-[#1B1116]/10 hover:border-[#C84B31]/50 shadow-xs transition cursor-pointer"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Catégories
                                        </p>
                                        <span className="text-[11px] font-semibold text-[#C84B31]">
                                            {isCardOwnedByRole('categories')
                                                ? 'Gérer'
                                                : 'Lecture seule'}
                                        </span>
                                    </div>
                                    <p className="text-2xl font-extrabold mt-2 text-[#1B1116]">
                                        {categories.length}
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleHomeCardClick('products')}
                                    className="text-left bg-white p-5 rounded-2xl border border-[#1B1116]/10 hover:border-[#C84B31]/50 shadow-xs transition cursor-pointer"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Produits
                                        </p>
                                        <span className="text-[11px] font-semibold text-[#C84B31]">
                                            {isCardOwnedByRole('products')
                                                ? 'Gérer'
                                                : 'Lecture seule'}
                                        </span>
                                    </div>
                                    <p className="text-2xl font-extrabold mt-2 text-[#1B1116]">
                                        {products.length}
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleHomeCardClick('movements')}
                                    className="text-left bg-white p-5 rounded-2xl border border-[#1B1116]/10 hover:border-[#C84B31]/50 shadow-xs transition cursor-pointer"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Mouvements
                                        </p>
                                        <span className="text-[11px] font-semibold text-[#C84B31]">
                                            {isCardOwnedByRole('movements')
                                                ? 'Gérer'
                                                : 'Lecture seule'}
                                        </span>
                                    </div>
                                    <p className="text-2xl font-extrabold mt-2 text-[#1B1116]">
                                        {movements.length}
                                    </p>
                                </button>

                                <div className="bg-white p-5 rounded-2xl border border-[#C84B31]/30 shadow-xs">
                                    <p className="text-xs uppercase tracking-wider text-[#C84B31] font-semibold">
                                        Montant
                                    </p>
                                    <p className="text-2xl font-extrabold mt-2 text-emerald-700">
                                        {formatFcfa(montantStockTotal)}
                                    </p>
                                </div>
                            </section>

                            <section className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-4">
                                <h2 className="text-base font-bold text-[#1B1116]">
                                    Répartition du montant par catégorie
                                </h2>

                                {categoryDistribution.length === 0 ? (
                                    <p className="text-sm text-[#1B1116]/55">
                                        Aucune statistique de catégorie disponible.
                                    </p>
                                ) : (
                                    <div className="space-y-3.5">
                                        {categoryDistribution.map((row) => (
                                            <div key={row.id} className="space-y-1.5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-semibold text-[#1B1116]">
                                                        {row.name}{' '}
                                                        <span className="text-[#1B1116]/55 font-normal">
                                                            ({row.count} produit(s) · {row.units} u.)
                                                        </span>
                                                    </span>
                                                    <span className="font-bold text-[#C84B31]">
                                                        {formatFcfa(row.value)}
                                                    </span>
                                                </div>
                                                <div className="h-2.5 rounded-full bg-[#FBF8F4] overflow-hidden border border-[#1B1116]/8">
                                                    <div
                                                        className="h-full rounded-full bg-[#C84B31] transition-all duration-300"
                                                        style={{ width: `${row.percent}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    )}

                    {/* Vues lecture seule au centre (quand l'utilisateur clique sur une carte hors rôle) */}
                    {isReadOnlyTab && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1116]/10 pb-4">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('home')}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                    >
                                        <ArrowLeftIcon />
                                        <span>Retour</span>
                                    </button>
                                    <h1 className="text-xl font-bold text-[#1B1116]">
                                        {activeTab === 'readonly_categories' && 'Catégories'}
                                        {activeTab === 'readonly_products' && 'Produits'}
                                        {activeTab === 'readonly_movements' && 'Mouvements de stock'}
                                    </h1>
                                </div>
                                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#FBF8F4] text-[#1B1116]/75 border border-[#1B1116]/15">
                                    Lecture seule
                                </span>
                            </div>

                            <div className="space-y-3 text-sm">
                                {activeTab === 'readonly_categories' &&
                                    (categories.length === 0 ? (
                                        <p className="text-[#1B1116]/55 py-4 text-center">
                                            Aucune catégorie enregistrée.
                                        </p>
                                    ) : (
                                        categories.map((c) => {
                                            const catProducts =
                                                productsByCategoryId.get(String(c.id)) || [];
                                            return (
                                                <div
                                                    key={c.id}
                                                    className="p-3.5 rounded-xl border border-[#1B1116]/10 space-y-2"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold">{c.name}</span>
                                                        <span className="text-xs text-[#1B1116]/60">
                                                            {catProducts.length} produit(s)
                                                        </span>
                                                    </div>
                                                    {catProducts.length > 0 && (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {catProducts.map((pr) => (
                                                                <span
                                                                    key={pr.id}
                                                                    className="px-2 py-0.5 rounded-md bg-[#FBF8F4] text-xs"
                                                                >
                                                                    {pr.name} ({getProductStock(pr)})
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })
                                    ))}

                                {activeTab === 'readonly_products' &&
                                    (products.length === 0 ? (
                                        <p className="text-[#1B1116]/55 py-4 text-center">
                                            Aucun produit enregistré.
                                        </p>
                                    ) : (
                                        products.map((p) => {
                                            const catName =
                                                p.category_name ||
                                                categoryById.get(String(p.category))?.name ||
                                                'Sans catégorie';
                                            return (
                                                <div
                                                    key={p.id}
                                                    className="p-3.5 rounded-xl border border-[#1B1116]/10 flex flex-wrap items-center justify-between gap-2"
                                                >
                                                    <div>
                                                        <strong className="font-semibold">{p.name}</strong>
                                                        <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-[#C84B31]/10 text-[#C84B31] font-semibold">
                                                            {catName}
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-[#1B1116]/75 font-semibold">
                                                        {formatFcfa(getProductPrice(p))} · Stock :{' '}
                                                        {getProductStock(p)}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ))}

                                {activeTab === 'readonly_movements' &&
                                    (movements.length === 0 ? (
                                        <p className="text-[#1B1116]/55 py-4 text-center">
                                            Aucun mouvement enregistré.
                                        </p>
                                    ) : (
                                        movements.map((m) => {
                                            const type = m.movement_type || m.type;
                                            const isOut = type === 'OUT' || type === 'Sortie';
                                            return (
                                                <div
                                                    key={m.id}
                                                    className="p-3.5 rounded-xl border border-[#1B1116]/10 flex flex-wrap items-center justify-between gap-2"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                                                isOut
                                                                    ? 'bg-[#C84B31]/15 text-[#C84B31]'
                                                                    : 'bg-emerald-100 text-emerald-800'
                                                            }`}
                                                        >
                                                            {isOut ? 'Sortie' : 'Entrée'}
                                                        </span>
                                                        <strong className="font-semibold">
                                                            {m.product_name || m.product}
                                                        </strong>
                                                    </div>
                                                    <div className="text-xs font-semibold text-[#1B1116]/75">
                                                        {isOut ? `-${m.quantity}` : `+${m.quantity}`} ·{' '}
                                                        {formatFcfa(getMovementAmount(m))}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ))}
                            </div>
                        </div>
                    )}

                    {/* Section Catégories (Category Manager / autres hors Movement Manager) */}
                    {activeTab === 'categories' && !isMovementManager && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('home')}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                    >
                                        <ArrowLeftIcon />
                                        <span>Retour</span>
                                    </button>
                                    <h1 className="text-xl font-bold text-[#1B1116]">Catégories</h1>
                                </div>

                                <div className="flex items-center gap-2.5">
                                    {caps.canManageCategories && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => {
                                                setCategoryNameInput('');
                                                setIsCreateCategoryModalOpen(true);
                                            }}
                                            className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold cursor-pointer"
                                        >
                                            Ajouter
                                        </button>
                                    )}
                                    <span
                                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                                            caps.canManageCategories
                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                : 'bg-[#FBF8F4] text-[#1B1116]/70 border-[#1B1116]/15'
                                        }`}
                                    >
                                        {caps.canManageCategories ? 'Écriture autorisée' : 'Lecture seule'}
                                    </span>
                                </div>
                            </div>

                            <ul className="divide-y divide-[#1B1116]/10 text-sm">
                                {categories.length === 0 ? (
                                    <li className="py-6 text-center text-[#1B1116]/55">
                                        Aucune catégorie enregistrée.
                                    </li>
                                ) : (
                                    categories.map((c) => (
                                        <li
                                            key={c.id}
                                            className="py-3 flex flex-wrap items-center justify-between gap-2"
                                        >
                                            <div>
                                                <span className="font-semibold">{c.name}</span>
                                                {c.description && (
                                                    <span className="text-[#1B1116]/60 ml-2">
                                                        {c.description}
                                                    </span>
                                                )}
                                            </div>
                                            {caps.canManageCategories && (
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => openEditCategoryModal(c)}
                                                        className="text-xs font-semibold text-[#1B1116] hover:underline cursor-pointer"
                                                    >
                                                        Modifier
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => setCategoryToDelete(c)}
                                                        className="text-xs font-semibold text-[#C84B31] hover:underline cursor-pointer"
                                                    >
                                                        Supprimer
                                                    </button>
                                                </div>
                                            )}
                                        </li>
                                    ))
                                )}
                            </ul>
                        </div>
                    )}

                    {/* Section Produits (Product Manager / autres hors Movement Manager) */}
                    {activeTab === 'products' && !isMovementManager && (
                        <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('home')}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                    >
                                        <ArrowLeftIcon />
                                        <span>Retour</span>
                                    </button>
                                    <h1 className="text-xl font-bold text-[#1B1116]">Produits</h1>
                                </div>

                                <div className="flex items-center gap-2.5">
                                    {caps.canManageProducts && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={openCreateProductModal}
                                            className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold cursor-pointer"
                                        >
                                            Ajouter
                                        </button>
                                    )}
                                    <span
                                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                                            caps.canManageProducts
                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                : 'bg-[#FBF8F4] text-[#1B1116]/70 border-[#1B1116]/15'
                                        }`}
                                    >
                                        {caps.canManageProducts ? 'Écriture autorisée' : 'Lecture seule'}
                                    </span>
                                </div>
                            </div>

                            <ul className="divide-y divide-[#1B1116]/10 text-sm">
                                {products.length === 0 ? (
                                    <li className="py-6 text-center text-[#1B1116]/55">
                                        Aucun produit enregistré.
                                    </li>
                                ) : (
                                    products.map((p) => {
                                        const catName =
                                            p.category_name ||
                                            categoryById.get(String(p.category))?.name ||
                                            'Sans catégorie';
                                        return (
                                            <li
                                                key={p.id}
                                                className="py-3 flex flex-wrap items-center justify-between gap-2"
                                            >
                                                <span>
                                                    <strong className="font-semibold">{p.name}</strong>
                                                    <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-[#C84B31]/10 text-[#C84B31] font-semibold">
                                                        {catName}
                                                    </span>
                                                    <span className="text-xs text-[#1B1116]/65 ml-2">
                                                        · {formatFcfa(getProductPrice(p))}
                                                    </span>
                                                    <span className="text-xs text-[#1B1116]/65 ml-2">
                                                        · Stock : {getProductStock(p)}
                                                    </span>
                                                </span>
                                                {caps.canManageProducts && (
                                                    <div className="flex items-center gap-3">
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() => openEditProductModal(p)}
                                                            className="text-xs font-semibold text-[#1B1116] hover:underline cursor-pointer"
                                                        >
                                                            Modifier
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() => setProductToDelete(p)}
                                                            className="text-xs font-semibold text-[#C84B31] hover:underline cursor-pointer"
                                                        >
                                                            Supprimer
                                                        </button>
                                                    </div>
                                                )}
                                            </li>
                                        );
                                    })
                                )}
                            </ul>
                        </div>
                    )}

                    {/* Section Mouvements */}
                    {activeTab === 'movements' && (
                        <div className="space-y-6">
                            {isMovementManager && !movementFlow && (
                                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                    <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-xs">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Catégories
                                        </p>
                                        <p className="text-2xl font-extrabold mt-2 text-[#1B1116]">
                                            {categories.length}
                                        </p>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-xs">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Mouvements
                                        </p>
                                        <p className="text-2xl font-extrabold mt-2 text-[#1B1116]">
                                            {movements.length}
                                        </p>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border border-[#1B1116]/10 shadow-xs">
                                        <p className="text-xs uppercase tracking-wider text-[#1B1116]/60 font-semibold">
                                            Produits
                                        </p>
                                        <p className="text-2xl font-extrabold mt-2 text-[#1B1116]">
                                            {products.length}
                                        </p>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border border-[#C84B31]/30 shadow-xs">
                                        <p className="text-xs uppercase tracking-wider text-[#C84B31] font-semibold">
                                            Montant
                                        </p>
                                        <p className="text-2xl font-extrabold mt-2 text-emerald-700">
                                            {formatFcfa(montantStockTotal)}
                                        </p>
                                    </div>
                                </section>
                            )}

                            {/* Étape 1 (au centre) : Choisir une catégorie (liste) */}
                            {isMovementManager && movementFlow?.step === 'category' && (
                                <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setMovementFlow(null)}
                                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                            >
                                                <ArrowLeftIcon />
                                                <span>Retour</span>
                                            </button>
                                            <div>
                                                <h1 className="text-xl font-bold text-[#1B1116]">
                                                    {movementFlow.mode === 'IN'
                                                        ? 'Faire des entrées — Choisir une catégorie'
                                                        : 'Faire des sorties — Choisir une catégorie'}
                                                </h1>
                                                <p className="text-xs text-[#1B1116]/60">
                                                    Étape 1/2 : sélectionnez une catégorie puis validez.
                                                </p>
                                            </div>
                                        </div>

                                        <input
                                            type="search"
                                            value={movementCategorySearch}
                                            onChange={(e) => setMovementCategorySearch(e.target.value)}
                                            placeholder="Rechercher par mot-clé..."
                                            className="border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm bg-[#FBF8F4]/60 focus:bg-white focus:outline-none focus:border-[#C84B31] w-full sm:w-72"
                                        />
                                    </div>

                                    <form onSubmit={handleValidateCategorySelection} className="space-y-4">
                                        {filteredMovementCategories.length === 0 ? (
                                            <p className="text-sm text-[#1B1116]/55 py-4 text-center">
                                                Aucune catégorie correspondante.
                                            </p>
                                        ) : (
                                            <ul
                                                role="radiogroup"
                                                aria-label="Liste des catégories"
                                                className="divide-y divide-[#1B1116]/10 border border-[#1B1116]/10 rounded-xl overflow-hidden max-h-80 overflow-y-auto"
                                            >
                                                {filteredMovementCategories.map((cat) => {
                                                    const isSelected =
                                                        String(cat.id) === String(selectedCategoryId);
                                                    const count = (
                                                        productsByCategoryId.get(String(cat.id)) || []
                                                    ).length;
                                                    return (
                                                        <li key={cat.id}>
                                                            <button
                                                                type="button"
                                                                role="radio"
                                                                aria-checked={isSelected}
                                                                onClick={() =>
                                                                    setSelectedCategoryId(String(cat.id))
                                                                }
                                                                className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
                                                                    isSelected
                                                                        ? 'bg-[#C84B31]/10 text-[#1B1116]'
                                                                        : 'bg-white hover:bg-[#FBF8F4]'
                                                                }`}
                                                            >
                                                                <div className="min-w-0">
                                                                    <p className="font-semibold text-sm text-[#1B1116] truncate">
                                                                        {cat.name}
                                                                    </p>
                                                                    {cat.description && (
                                                                        <p className="text-xs text-[#1B1116]/60 truncate">
                                                                            {cat.description}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <span className="text-xs font-semibold text-[#1B1116]/65 shrink-0">
                                                                    {count} produit(s)
                                                                </span>
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}

                                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1B1116]/10">
                                            <button
                                                type="button"
                                                onClick={() => setMovementFlow(null)}
                                                className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                            >
                                                Retour
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={!selectedCategoryId}
                                                className="px-5 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold disabled:opacity-45 cursor-pointer"
                                            >
                                                Valider
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* Étape 2 (au centre) : Choisir un produit (liste) et saisir la quantité */}
                            {isMovementManager && movementFlow?.step === 'product' && (
                                <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setMovementFlow((prev) =>
                                                        prev ? { ...prev, step: 'category' } : null
                                                    )
                                                }
                                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                            >
                                                <ArrowLeftIcon />
                                                <span>Retour</span>
                                            </button>
                                            <div>
                                                <h1 className="text-xl font-bold text-[#1B1116]">
                                                    {movementFlow.mode === 'IN'
                                                        ? 'Faire des entrées — Choisir un produit'
                                                        : 'Faire des sorties — Choisir un produit'}
                                                </h1>
                                                <p className="text-xs text-[#1B1116]/60">
                                                    Étape 2/2 · Catégorie :{' '}
                                                    <strong>{selectedCategory?.name}</strong>
                                                </p>
                                            </div>
                                        </div>

                                        <input
                                            type="search"
                                            value={movementProductSearch}
                                            onChange={(e) => setMovementProductSearch(e.target.value)}
                                            placeholder="Rechercher par mot-clé..."
                                            className="border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm bg-[#FBF8F4]/60 focus:bg-white focus:outline-none focus:border-[#C84B31] w-full sm:w-72"
                                        />
                                    </div>

                                    <form onSubmit={handleValidateMovementFlow} className="space-y-4">
                                        {filteredMovementProducts.length === 0 ? (
                                            <p className="text-sm text-[#1B1116]/55 py-4 text-center">
                                                Aucun produit correspondant dans cette catégorie.
                                            </p>
                                        ) : (
                                            <ul
                                                role="radiogroup"
                                                aria-label="Liste des produits"
                                                className="divide-y divide-[#1B1116]/10 border border-[#1B1116]/10 rounded-xl overflow-hidden max-h-64 overflow-y-auto"
                                            >
                                                {filteredMovementProducts.map((pr) => {
                                                    const isSelected =
                                                        String(pr.id) === String(selectedProductId);
                                                    return (
                                                        <li key={pr.id}>
                                                            <button
                                                                type="button"
                                                                role="radio"
                                                                aria-checked={isSelected}
                                                                onClick={() =>
                                                                    setSelectedProductId(String(pr.id))
                                                                }
                                                                className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
                                                                    isSelected
                                                                        ? 'bg-[#C84B31]/10 text-[#1B1116]'
                                                                        : 'bg-white hover:bg-[#FBF8F4]'
                                                                }`}
                                                            >
                                                                <div className="min-w-0">
                                                                    <p className="font-semibold text-sm text-[#1B1116] truncate">
                                                                        {pr.name}
                                                                    </p>
                                                                    <p className="text-xs text-[#1B1116]/60">
                                                                        {formatFcfa(getProductPrice(pr))}
                                                                    </p>
                                                                </div>
                                                                <span className="text-xs font-semibold text-[#1B1116]/75 shrink-0">
                                                                    Stock : {getProductStock(pr)}
                                                                </span>
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                            <div className="space-y-1">
                                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                                    {movementFlow.mode === 'IN'
                                                        ? 'Quantité à ajouter'
                                                        : 'Quantité à retirer'}
                                                </label>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    required
                                                    value={movementForm.quantity}
                                                    onChange={(e) =>
                                                        setMovementForm((p) => ({
                                                            ...p,
                                                            quantity: e.target.value,
                                                        }))
                                                    }
                                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                                />
                                            </div>

                                            <div className="space-y-1">
                                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                                    Note (optionnel)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={movementForm.note}
                                                    onChange={(e) =>
                                                        setMovementForm((p) => ({
                                                            ...p,
                                                            note: e.target.value,
                                                        }))
                                                    }
                                                    placeholder={
                                                        movementFlow.mode === 'IN'
                                                            ? 'ex. Réapprovisionnement fournisseur'
                                                            : 'ex. Vente comptoir'
                                                    }
                                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                                />
                                            </div>
                                        </div>

                                        {selectedProduct && (
                                            <div className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F4] border border-[#1B1116]/10 text-xs flex items-center justify-between">
                                                <span className="font-semibold text-[#1B1116]">
                                                    {selectedProduct.name}
                                                </span>
                                                <span className="font-bold text-[#C84B31]">
                                                    Stock actuel : {getProductStock(selectedProduct)}
                                                </span>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1B1116]/10">
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() =>
                                                    setMovementFlow((prev) =>
                                                        prev ? { ...prev, step: 'category' } : null
                                                    )
                                                }
                                                className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                            >
                                                Retour
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={busy || !selectedProductId}
                                                className={`px-5 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 cursor-pointer ${
                                                    movementFlow.mode === 'IN'
                                                        ? 'bg-emerald-700 hover:bg-emerald-800'
                                                        : 'bg-[#C84B31] hover:bg-[#b03e27]'
                                                }`}
                                            >
                                                {busy ? 'Enregistrement...' : 'Valider'}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* Historique des mouvements */}
                            {!movementFlow && (
                                <div className="bg-white p-6 rounded-2xl border border-[#1B1116]/10 space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('home')}
                                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1B1116]/20 text-xs font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                            >
                                                <ArrowLeftIcon />
                                                <span>Retour</span>
                                            </button>
                                            <div>
                                                <h1 className="text-xl font-bold text-[#1B1116]">
                                                    Mouvements de stock
                                                </h1>
                                                <p className="text-xs text-[#1B1116]/65 mt-0.5">
                                                    Montant total du stock :{' '}
                                                    <strong className="text-emerald-700">
                                                        {formatFcfa(montantStockTotal)}
                                                    </strong>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5">
                                            {caps.canCreateMovements && (
                                                <>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => startMovementFlow('IN')}
                                                        className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-45 transition cursor-pointer"
                                                    >
                                                        Faire des entrées
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => startMovementFlow('OUT')}
                                                        className="px-4 py-2 rounded-xl bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold disabled:opacity-45 transition cursor-pointer"
                                                    >
                                                        Faire des sorties
                                                    </button>
                                                </>
                                            )}
                                            <span
                                                className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                                                    caps.canCreateMovements
                                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                        : 'bg-[#FBF8F4] text-[#1B1116]/70 border-[#1B1116]/15'
                                                }`}
                                            >
                                                {caps.canCreateMovements
                                                    ? 'Écriture autorisée'
                                                    : 'Lecture seule'}
                                            </span>
                                        </div>
                                    </div>

                                    <ul className="divide-y divide-[#1B1116]/10 text-sm">
                                        {movements.length === 0 ? (
                                            <li className="py-6 text-center text-[#1B1116]/55">
                                                Aucun mouvement enregistré.
                                            </li>
                                        ) : (
                                            movements.map((m) => {
                                                const type = m.movement_type || m.type;
                                                const isOut = type === 'OUT' || type === 'Sortie';
                                                const amount = getMovementAmount(m);
                                                const product = productById.get(String(m?.product));
                                                const remainingStock =
                                                    m?.remaining_stock ??
                                                    m?.stock_after ??
                                                    (product ? getProductStock(product) : null);

                                                return (
                                                    <li
                                                        key={m.id}
                                                        className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                                                    >
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span
                                                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                                    isOut
                                                                        ? 'bg-[#C84B31]/15 text-[#C84B31]'
                                                                        : 'bg-emerald-100 text-emerald-800'
                                                                }`}
                                                            >
                                                                {isOut ? 'Sortie' : 'Entrée'}
                                                            </span>
                                                            <strong>{m.product_name || m.product}</strong>
                                                            <span className="text-[#1B1116]/70">
                                                                · Qté :{' '}
                                                                {isOut
                                                                    ? `-${m.quantity}`
                                                                    : `+${m.quantity}`}
                                                            </span>
                                                            {remainingStock !== null &&
                                                                remainingStock !== undefined && (
                                                                    <span className="px-2 py-0.5 rounded-md bg-[#FBF8F4] border border-[#1B1116]/12 text-xs font-semibold text-[#1B1116]/80">
                                                                        Stock restant : {remainingStock}
                                                                    </span>
                                                                )}
                                                        </div>

                                                        <div className="flex items-center gap-4 text-xs">
                                                            <span className="font-bold text-[#1B1116]/85">
                                                                {formatFcfa(amount)}
                                                            </span>
                                                            <span className="text-[#1B1116]/60">
                                                                {m.created_by_name || m.actor || ''}{' '}
                                                                {m.created_at
                                                                    ? `· ${new Date(
                                                                          m.created_at
                                                                      ).toLocaleString('fr-FR')}`
                                                                    : ''}
                                                            </span>
                                                        </div>
                                                    </li>
                                                );
                                            })
                                        )}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>

            {/* Modale : Ajouter une catégorie */}
            {isCreateCategoryModalOpen && caps.canManageCategories && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="create-category-modal-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="create-category-modal-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Nouvelle catégorie
                            </h2>
                            <button
                                type="button"
                                onClick={() => setIsCreateCategoryModalOpen(false)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form onSubmit={handleCreateCategory} className="space-y-4">
                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Nom de la catégorie
                                </label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    value={categoryNameInput}
                                    onChange={(e) => setCategoryNameInput(e.target.value)}
                                    placeholder="ex. Littérature"
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setIsCreateCategoryModalOpen(false)}
                                    className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    {busy ? 'Enregistrement...' : 'Ajouter'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modale : Ajouter un produit */}
            {isCreateProductModalOpen && caps.canManageProducts && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="create-product-modal-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="create-product-modal-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Nouveau produit
                            </h2>
                            <button
                                type="button"
                                onClick={() => setIsCreateProductModalOpen(false)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form onSubmit={handleCreateProduct} className="space-y-3.5">
                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Nom du produit / livre
                                </label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    value={productForm.name}
                                    onChange={(e) =>
                                        setProductForm((p) => ({ ...p, name: e.target.value }))
                                    }
                                    placeholder="ex. Roman contemporain"
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="block text-xs font-semibold text-[#1B1116]/70">
                                        SKU / Code (optionnel)
                                    </label>
                                    <input
                                        type="text"
                                        value={productForm.sku}
                                        onChange={(e) =>
                                            setProductForm((p) => ({ ...p, sku: e.target.value }))
                                        }
                                        placeholder="ex. LIV-001"
                                        className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="block text-xs font-semibold text-[#1B1116]/70">
                                        Prix unitaire
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        value={productForm.unit_price}
                                        onChange={(e) =>
                                            setProductForm((p) => ({
                                                ...p,
                                                unit_price: e.target.value,
                                            }))
                                        }
                                        className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Catégorie
                                </label>
                                <select
                                    value={productForm.category}
                                    onChange={(e) =>
                                        setProductForm((p) => ({
                                            ...p,
                                            category: e.target.value,
                                        }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm bg-white"
                                >
                                    <option value="">Sans catégorie</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setIsCreateProductModalOpen(false)}
                                    className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    {busy ? 'Enregistrement...' : 'Ajouter'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modale de confirmation : Modifier une catégorie */}
            {categoryToEdit && caps.canManageCategories && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="edit-category-modal-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="edit-category-modal-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Confirmer la modification
                            </h2>
                            <button
                                type="button"
                                onClick={() => setCategoryToEdit(null)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <p className="text-sm text-[#1B1116]/75">
                            Êtes-vous vraiment sûr de vouloir modifier la catégorie{' '}
                            <strong className="text-[#1B1116]">{categoryToEdit.name}</strong> ?
                        </p>

                        <form onSubmit={handleConfirmEditCategory} className="space-y-3.5">
                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Nom de la catégorie
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={editCategoryForm.name}
                                    onChange={(e) =>
                                        setEditCategoryForm((p) => ({
                                            ...p,
                                            name: e.target.value,
                                        }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Description (optionnel)
                                </label>
                                <input
                                    type="text"
                                    value={editCategoryForm.description}
                                    onChange={(e) =>
                                        setEditCategoryForm((p) => ({
                                            ...p,
                                            description: e.target.value,
                                        }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setCategoryToEdit(null)}
                                    className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    {busy ? 'Enregistrement...' : 'Oui, modifier'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modale de confirmation : Supprimer une catégorie */}
            {categoryToDelete && caps.canManageCategories && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-category-modal-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="delete-category-modal-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Confirmer la suppression
                            </h2>
                            <button
                                type="button"
                                onClick={() => setCategoryToDelete(null)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <p className="text-sm text-[#1B1116]/75">
                            Êtes-vous vraiment sûr de vouloir supprimer la catégorie{' '}
                            <strong className="text-[#1B1116]">{categoryToDelete.name}</strong> ?
                            Cette action est irréversible.
                        </p>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setCategoryToDelete(null)}
                                className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                Annuler
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={handleConfirmDeleteCategory}
                                className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                            >
                                {busy ? 'Suppression...' : 'Oui, supprimer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modale de confirmation : Modifier un produit */}
            {productToEdit && caps.canManageProducts && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="edit-product-modal-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="edit-product-modal-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Confirmer la modification
                            </h2>
                            <button
                                type="button"
                                onClick={() => setProductToEdit(null)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <p className="text-sm text-[#1B1116]/75">
                            Êtes-vous vraiment sûr de vouloir modifier le produit{' '}
                            <strong className="text-[#1B1116]">{productToEdit.name}</strong> ?
                        </p>

                        <form onSubmit={handleConfirmEditProduct} className="space-y-3.5">
                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Nom du produit
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={editProductForm.name}
                                    onChange={(e) =>
                                        setEditProductForm((p) => ({
                                            ...p,
                                            name: e.target.value,
                                        }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="block text-xs font-semibold text-[#1B1116]/70">
                                        SKU / Code
                                    </label>
                                    <input
                                        type="text"
                                        value={editProductForm.sku}
                                        onChange={(e) =>
                                            setEditProductForm((p) => ({
                                                ...p,
                                                sku: e.target.value,
                                            }))
                                        }
                                        className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="block text-xs font-semibold text-[#1B1116]/70">
                                        Prix unitaire
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        value={editProductForm.unit_price}
                                        onChange={(e) =>
                                            setEditProductForm((p) => ({
                                                ...p,
                                                unit_price: e.target.value,
                                            }))
                                        }
                                        className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="block text-xs font-semibold text-[#1B1116]/70">
                                    Catégorie
                                </label>
                                <select
                                    value={editProductForm.category}
                                    onChange={(e) =>
                                        setEditProductForm((p) => ({
                                            ...p,
                                            category: e.target.value,
                                        }))
                                    }
                                    className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm bg-white"
                                >
                                    <option value="">Sans catégorie</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setProductToEdit(null)}
                                    className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    {busy ? 'Enregistrement...' : 'Oui, modifier'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modale de confirmation : Supprimer un produit */}
            {productToDelete && caps.canManageProducts && (
                <div
                    className="fixed inset-0 z-50 bg-[#1B1116]/35 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-product-modal-title"
                >
                    <div className="w-full max-w-md bg-white rounded-2xl border border-[#1B1116]/10 p-6 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2
                                id="delete-product-modal-title"
                                className="font-bold text-lg text-[#1B1116]"
                            >
                                Confirmer la suppression
                            </h2>
                            <button
                                type="button"
                                onClick={() => setProductToDelete(null)}
                                aria-label="Fermer"
                                className="p-1 rounded-lg text-[#1B1116]/60 hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <p className="text-sm text-[#1B1116]/75">
                            Êtes-vous vraiment sûr de vouloir supprimer le produit{' '}
                            <strong className="text-[#1B1116]">{productToDelete.name}</strong> ?
                            Cette action est irréversible.
                        </p>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setProductToDelete(null)}
                                className="px-4 py-2 rounded-lg border border-[#1B1116]/20 text-sm font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                            >
                                Annuler
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={handleConfirmDeleteProduct}
                                className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#b03e27] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                            >
                                {busy ? 'Suppression...' : 'Oui, supprimer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};