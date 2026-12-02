const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { detail: `Erreur HTTP ${response.status}` };
    }
    const error = new Error('Erreur API');
    error.status = response.status;
    error.data = errorData;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const api = {
  // Catégories
  getCategories: () => request('/categories/'),
  createCategory: (payload) =>
    request('/categories/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Produits
  getProducts: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/products/${query ? `?${query}` : ''}`);
  },
  getSummary: () => request('/products/summary/'),
  createProduct: (payload) =>
    request('/products/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProduct: (id, payload) =>
    request(`/products/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id) =>
    request(`/products/${id}/`, {
      method: 'DELETE',
    }),

  // Mouvements de stock (IN / OUT)
  getMovements: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/movements/${query ? `?${query}` : ''}`);
  },
  createMovement: (payload) =>
    request('/movements/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};