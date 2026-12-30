import React, { useState } from 'react';

const MAX_IMAGE_BYTES = 1024 * 1024; // 1 Mo max pour éviter de saturer le localStorage

function extractErrorMessage(err) {
  const data = err?.data;
  if (err?.status === 409 && data?.code === 'tenant_conflict') {
    return "Conflit d'entreprise : sélectionnez une société active avant d'ajouter un article.";
  }
  if (!data) return err?.message || "Impossible d'ajouter l'article sur le serveur.";
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  if (typeof data === 'object') {
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      const text = Array.isArray(val) ? val[0] : String(val);
      return `${firstKey} : ${text}`;
    }
  }
  return "Impossible d'ajouter l'article sur le serveur.";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Lecture de l’image impossible.'));
    reader.readAsDataURL(file);
  });
}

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
  const [erreur, setErreur] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErreur('Veuillez sélectionner un fichier image valide.');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErreur('L’image dépasse 1 Mo : choisissez un fichier plus léger.');
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setImageFile(file);
      setImagePreview(dataUrl);
      setErreur('');
    } catch (err) {
      setErreur(err?.message || 'Impossible de charger l’aperçu de l’image.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErreur('Veuillez saisir le nom de l’article.');
      return;
    }

    const prixNum = Number(price);
    if (!Number.isFinite(prixNum) || prixNum <= 0) {
      setErreur('Veuillez saisir un prix supérieur à 0.');
      return;
    }

    const stockNum = Number(stock);
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setErreur('Le stock initial doit être un entier supérieur ou égal à 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddProduct({
        name: trimmedName,
        price: prixNum,
        stock: stockNum,
        sku: sku.trim().toUpperCase(),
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
    } catch (err) {
      setErreur(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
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
            disabled={isSubmitting}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErreur('');
            }}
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
            min="1"
            required
            disabled={isSubmitting}
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              setErreur('');
            }}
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
            disabled={isSubmitting}
            value={stock}
            onChange={(e) => {
              setStock(e.target.value);
              setErreur('');
            }}
            className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#C84B31]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            SKU (optionnel)
          </label>
          <input
            type="text"
            disabled={isSubmitting}
            value={sku}
            onChange={(e) => {
              setSku(e.target.value);
              setErreur('');
            }}
            placeholder="Ex: SF-ECL-501"
            className="w-full border border-[#1B1116]/20 rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#C84B31]"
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
          disabled={isSubmitting}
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

      {erreur && (
        <p className="text-xs font-semibold text-[#C84B31] bg-[#C84B31]/10 px-3 py-2 rounded-lg">
          {erreur}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-sm rounded-lg border border-[#1B1116]/20 hover:bg-[#1B1116]/5 transition cursor-pointer disabled:opacity-50"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B1116] text-[#FBF8F4] hover:bg-[#322129] transition cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? 'Ajout...' : 'Ajouter l’article'}
        </button>
      </div>
    </form>
  );
}