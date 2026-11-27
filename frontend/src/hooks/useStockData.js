import { useState, useMemo } from 'react';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
} from '../data/initialStockData';

export function useStockData() {
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [customImages, setCustomImages] = useState({});

  const availableStockByCategory = useMemo(() => {
    return products.reduce((acc, product) => {
      const currentStock = Number(product.stock) || 0;
      acc[product.categoryId] = (acc[product.categoryId] || 0) + currentStock;
      return acc;
    }, {});
  }, [products]);

  const addCategory = ({ name, code, description, accentColor, imagePreview }) => {
    const trimmedName = name.trim();
    if (!trimmedName) return null;

    const generatedCode =
      code.trim().toUpperCase() ||
      trimmedName
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase() ||
      'CAT';

    const newId = `cat-${Date.now()}`;

    const createdCategory = {
      id: newId,
      name: trimmedName,
      code: generatedCode,
      description:
        description.trim() ||
        'Nouvelle catégorie ajoutée dans le catalogue StockFlow.',
      accentColor: accentColor || '#C84B31',
    };

    if (imagePreview) {
      setCustomImages((prev) => ({ ...prev, [newId]: imagePreview }));
    }

    setCategories((prev) => [createdCategory, ...prev]);
    return createdCategory;
  };

  const deleteCategory = (categoryId) => {
    setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
    setProducts((prev) => prev.filter((prd) => prd.categoryId !== categoryId));
    setCustomImages((prev) => {
      const next = { ...prev };
      delete next[categoryId];
      return next;
    });
  };

  const addProduct = (category, { name, price, stock, sku, imagePreview }) => {
    if (!category) return null;
    const trimmedName = name.trim();
    if (!trimmedName) return null;

    const parsedPrice = Math.max(0, Number(price) || 0);
    let parsedStock = Math.max(0, Math.floor(Number(stock) || 0));
    if (INITIAL_SETTINGS.preventNegativeStock && parsedStock < 0) {
      parsedStock = 0;
    }

    const generatedSku =
      sku.trim().toUpperCase() ||
      `SF-${category.code.slice(0, 3)}-${String(Date.now()).slice(-4)}`;

    const newProductId = `prd-${Date.now()}`;

    const createdProduct = {
      id: newProductId,
      categoryId: category.id,
      sku: generatedSku,
      name: trimmedName,
      price: parsedPrice,
      stock: parsedStock,
      minStock: INITIAL_SETTINGS.defaultMinStock ?? 5,
      supplierId: 'sup-1',
    };

    if (imagePreview) {
      setCustomImages((prev) => ({ ...prev, [newProductId]: imagePreview }));
    }

    setProducts((prev) => [createdProduct, ...prev]);
    return createdProduct;
  };

  const deleteProduct = (productId) => {
    setProducts((prev) => prev.filter((prd) => prd.id !== productId));
    setCustomImages((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const adjustStock = (productId, delta) => {
    setProducts((prev) =>
      prev.map((product) => {
        if (product.id !== productId) return product;
        const nextStock = product.stock + delta;
        if (INITIAL_SETTINGS.preventNegativeStock && nextStock < 0) {
          return product;
        }
        return { ...product, stock: nextStock };
      })
    );
  };

  return {
    categories,
    products,
    customImages,
    availableStockByCategory,
    addCategory,
    deleteCategory,
    addProduct,
    deleteProduct,
    adjustStock,
  };
}