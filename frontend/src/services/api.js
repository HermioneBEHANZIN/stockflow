const RAW_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000';

// Normalise pour éviter les doublons // ou /api/api
const API_ORIGIN = RAW_BASE_URL.replace(/\/+$/, '').replace(/\/api$/, '');
const INVENTORY_PREFIX = import.meta.env.VITE_INVENTORY_PREFIX || '/api/inventory';
const AUTH_PREFIX = import.meta.env.VITE_AUTH_PREFIX || '/api/auth';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let activeCompanyId = null;
let apiHooks = {
  onUnauthenticated: null,
  onTenantConflict: null,
  onForbidden: null,
};

export function setActiveCompanyId(companyId) {
  activeCompanyId =
    companyId === null || companyId === undefined || String(companyId).trim() === ''
      ? null
      : String(companyId);
}

export function getActiveCompanyId() {
  return activeCompanyId;
}

export function configureApiHooks(hooks = {}) {
  apiHooks = { ...apiHooks, ...hooks };
}

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function buildUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_ORIGIN}${normalizedPath}`;
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const { requireTenant = true, headers: customHeaders = {}, ...restOptions } = options;

  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  if (restOptions.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (requireTenant && activeCompanyId && !headers['X-Company-Id']) {
    headers['X-Company-Id'] = activeCompanyId;
  }

  if (MUTATING_METHODS.has(method) && !headers['X-CSRFToken']) {
    const csrfToken = readCookie('csrftoken');
    if (csrfToken) {
      headers['X-CSRFToken'] = csrfToken;
    }
  }

  const response = await fetch(buildUrl(path), {
    ...restOptions,
    method,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { detail: `Erreur HTTP ${response.status}` };
    }

    const code = errorData?.code;

    if (response.status === 401 || (response.status === 403 && code === 'not_authenticated')) {
      apiHooks.onUnauthenticated?.(errorData);
    } else if (response.status === 409 && code === 'tenant_conflict') {
      apiHooks.onTenantConflict?.(errorData);
    } else if (response.status === 403) {
      apiHooks.onForbidden?.(errorData);
    }

    const error = new Error(errorData?.detail || 'Erreur API');
    error.status = response.status;
    error.code = code;
    error.data = errorData;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const authApi = {
  csrf: () => request(`${AUTH_PREFIX}/csrf/`, { requireTenant: false }),
  login: (payload) =>
    request(`${AUTH_PREFIX}/login/`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireTenant: false,
    }),
  logout: () =>
    request(`${AUTH_PREFIX}/logout/`, {
      method: 'POST',
      requireTenant: false,
    }),
  me: () => request(`${AUTH_PREFIX}/me/`, { requireTenant: false }),
};

export const api = {
  // Catégories
  getCategories: () => request(`${INVENTORY_PREFIX}/categories/`),
  createCategory: (payload) =>
    request(`${INVENTORY_PREFIX}/categories/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id) =>
    request(`${INVENTORY_PREFIX}/categories/${id}/`, {
      method: 'DELETE',
    }),

  // Produits
  getProducts: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`${INVENTORY_PREFIX}/products/${query ? `?${query}` : ''}`);
  },
  getSummary: () => request(`${INVENTORY_PREFIX}/products/summary/`),
  createProduct: (payload) =>
    request(`${INVENTORY_PREFIX}/products/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProduct: (id, payload) =>
    request(`${INVENTORY_PREFIX}/products/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id) =>
    request(`${INVENTORY_PREFIX}/products/${id}/`, {
      method: 'DELETE',
    }),

  // Mouvements de stock (IN / OUT)
  getMovements: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`${INVENTORY_PREFIX}/movements/${query ? `?${query}` : ''}`);
  },
  createMovement: (payload) =>
    request(`${INVENTORY_PREFIX}/movements/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};