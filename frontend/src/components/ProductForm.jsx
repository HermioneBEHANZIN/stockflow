import React, { useState, useEffect } from 'react';

export function ProductForm({
  categoryName,
  currencySymbol = 'FCFA',
  onAddProduct,
  onClose,
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [sku, setSku] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddProduct({
      name,
      price,
      stock,
      sku,
      imageFile,
      imagePreview,
    });

    setName('');
    setPrice('');
    setStock('0');
    setSku('');
    setImageFile(null);
    setImagePreview('');
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white border border-[#1B1116]/15 p-5 shadow-sm space-y-4"
    >
      <h2 className="text-base font-bold">
        Nouvel article dans « {categoryName} »
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold mb-1">
            Nom de l’article *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Lampe Studio LED Pro"
            className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Prix ({currencySymbol || 'FCFA'}) *
          </label>
          <input
            type="number"
            step="1"
            min="0"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Ex: 25000"
            className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Stock initial *
          </label>
          <input
            type="number"
            min="0"
            step="1"
            required
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            SKU (optionnel)
          </label>
          <input
            type="text"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="Ex: SF-ECL-501"
            className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">
          Image de l’article
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          className="w-full sm:w-96 text-xs text-[#1B1116]/80 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#1B1116] file:text-[#FBF8F4] hover:file:bg-[#322129] file:cursor-pointer border border-[#1B1116]/20 rounded-lg p-1"
        />
        {imageFile && (
          <p className="mt-1 text-[11px] text-[#1B1116]/60 truncate">
            {imageFile.name}
          </p>
        )}
      </div>

      {imagePreview && (
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FBF8F4] border border-[#1B1116]/10">
          <img
            src={imagePreview}
            alt="Aperçu de l’article"
            className="h-14 w-20 object-cover rounded-lg border border-[#1B1116]/10"
          />
          <div className="text-xs">
            <p className="font-semibold">Aperçu de l’image sélectionnée</p>
            <p className="text-[#1B1116]/60">{imageFile?.name}</p>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm rounded-lg border border-[#1B1116]/20 hover:bg-[#1B1116]/5 transition cursor-pointer"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B1116] text-[#FBF8F4] hover:bg-[#322129] transition cursor-pointer"
        >
          Ajouter l’article
        </button>
      </div>
    </form>
  );
}