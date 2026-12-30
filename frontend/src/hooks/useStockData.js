import { useState, useEffect, useMemo, useCallback } from 'react';
import { INITIAL_SETTINGS } from '../data/initialStockData';
import { api, getActiveCompanyId } from '../services/api';

const IMAGES_STORAGE_PREFIX = 'stockflow_custom_images_v1';
const DEFAULT_PALETTE = ['#C84B31', '#2D6A4F', '#1D4ED8', '#B45309', '#6D28D9'];

function getImagesStorageKey(companyId) {
  return `${IMAGES_STORAGE_PREFIX}_company_${companyId ?? 'none'}`;
}

function loadImagesForCompany(companyId) {
  try {
    const saved = localStorage.getItem(getImagesStorageKey(companyId));
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

function normalizeCategory(raw, index = 0) {
  return {
    id: raw.id,
    name: raw.name,
    slug: raw.slug,
    code:
      (raw.slug || raw.name || 'CAT')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase() || 'CAT',
    description: `Catégorie ${raw.name} synchronisée avec PostgreSQL.`,
    accentColor: DEFAULT_PALETTE[index % DEFAULT_PALETTE.length],
    productsCount: raw.products_count ?? 0,
  };
}

function normalizeProduct(raw) {
  return {
    id: raw.id,
    categoryId: raw.category,
    categoryName: raw.category_name || '',
    sku: raw.sku,
    name: raw.name,
    price: Number(raw.unit_price) || 0,
    stock: Number(raw.stock_quantity) || 0,
    minStock: Number(raw.min_stock_threshold) ?? (INITIAL_SETTINGS.defaultMinStock ?? 5),
    isLowStock: Boolean(raw.is_low_stock),
    supplierId: 'sup-1',
  };
}

export function useStockData({ enabled = true, companyId = null } = {}) {
  const effectiveCompanyId = companyId ?? getActiveCompanyId();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [customImages, setCustomImages] = useState(() =>
    loadImagesForCompany(effectiveCompanyId)
  );

  // Recharger les images locales propres à l'entreprise courante
  useEffect(() => {
    setCustomImages(loadImagesForCompany(effectiveCompanyId));
  }, [effectiveCompanyId]);

  useEffect(() => {
    if (!effectiveCompanyId) return;
    try {
      localStorage.setItem(
        getImagesStorageKey(effectiveCompanyId),
        JSON.stringify(customImages)
      );
    } catch {
      // Ignore les erreurs de quota localStorage
    }
  }, [customImages, effectiveCompanyId]);

  const fetchStockData = useCallback(async () => {
    if (!enabled || !effectiveCompanyId) {
      setCategories([]);
      setProducts([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [rawCategories, rawProducts] = await Promise.all([
        api.getCategories(),
        api.getProducts(),
      ]);

      const catList = Array.isArray(rawCategories)
        ? rawCategories
        : rawCategories?.results || [];
      const prdList = Array.isArray(rawProducts)
        ? rawProducts
        : rawProducts?.results || [];

      setCategories(catList.map((cat, idx) => normalizeCategory(cat, idx)));
      setProducts(prdList.map(normalizeProduct));
    } catch (err) {
      setCategories([]);
      setProducts([]);
      setError(
        err?.data || {
          code: err?.code,
          detail: err?.message || 'Impossible de joindre l’API Django.',
        }
      );
    } finally {
      setLoading(false);
    }
  }, [enabled, effectiveCompanyId]);

  useEffect(() => {
    fetchStockData();
  }, [fetchStockData]);

  const availableStockByCategory = useMemo(() => {
    return products.reduce((acc, product) => {
      const currentStock = Number(product.stock) || 0;
      acc[product.categoryId] = (acc[product.categoryId] || 0) + currentStock;
      return acc;
    }, {});
  }, [products]);

  const addCategory = async ({ name, code, description, accentColor, imagePreview }) => {
    const trimmedName = (name || '').trim();
    if (!trimmedName) return null;

    const createdRaw = await api.createCategory({ name: trimmedName });

    const normalized = {
      ...normalizeCategory(createdRaw, categories.length),
      code:
        (code || '').trim().toUpperCase() ||
        normalizeCategory(createdRaw, categories.length).code,
      description:
        (description || '').trim() ||
        'Nouvelle catégorie ajoutée dans le catalogue StockFlow.',
      accentColor: accentColor || '#C84B31',
    };

    if (imagePreview) {
      setCustomImages((prev) => ({ ...prev, [normalized.id]: imagePreview }));
    }

    setCategories((prev) => [normalized, ...prev]);
    return normalized;
  };

  const deleteCategory = async (categoryId) => {
  await api.deleteCategory(categoryId);
  setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
  setProducts((prev) => prev.filter((prd) => prd.categoryId !== categoryId));
  setCustomImages((prev) => {
    const next = { ...prev };
    delete next[categoryId];
    return next;
  });
};

  const addProduct = async (category, { name, price, stock, sku, imagePreview }) => {
    if (!category) return null;
    const trimmedName = (name || '').trim();
    if (!trimmedName) return null;

    const parsedPrice = Math.max(0, Number(price) || 0);
    let parsedStock = Math.max(0, Math.floor(Number(stock) || 0));
    if (INITIAL_SETTINGS.preventNegativeStock && parsedStock < 0) {
      parsedStock = 0;
    }

    const payload = {
      name: trimmedName,
      category: category.id,
      unit_price: parsedPrice.toFixed(2),
      stock_quantity: parsedStock,
      min_stock_threshold: INITIAL_SETTINGS.defaultMinStock ?? 5,
    };

    const trimmedSku = (sku || '').trim().toUpperCase();
    if (trimmedSku) {
      payload.sku = trimmedSku;
    }

    const createdRaw = await api.createProduct(payload);
    const createdProduct = normalizeProduct(createdRaw);

    if (imagePreview) {
      setCustomImages((prev) => ({ ...prev, [createdProduct.id]: imagePreview }));
    }

    setProducts((prev) => [createdProduct, ...prev]);
    return createdProduct;
  };

  const deleteProduct = async (productId) => {
    await api.deleteProduct(productId);
    setProducts((prev) => prev.filter((prd) => prd.id !== productId));
    setCustomImages((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const adjustStock = async (productId, delta) => {
    if (!delta) return;
    const target = products.find((p) => p.id === productId);
    if (!target) return;

    const nextStock = target.stock + delta;
    if (INITIAL_SETTINGS.preventNegativeStock && nextStock < 0) {
      return;
    }

    const movementType = delta > 0 ? 'IN' : 'OUT';
    const quantity = Math.abs(delta);

    await api.createMovement({
      product: productId,
      movement_type: movementType,
      quantity,
      note:
        movementType === 'IN'
          ? 'Entrée de stock depuis StockFlow'
          : 'Sortie de stock depuis StockFlow',
    });

    await fetchStockData();
  };

  return {
    categories,
    products,
    customImages,
    availableStockByCategory,
    loading,
    error,
    refreshStock: fetchStockData,
    addCategory,
    deleteCategory,
    addProduct,
    deleteProduct,
    adjustStock,
  };
}