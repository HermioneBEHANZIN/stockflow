export const INITIAL_SETTINGS = {
  currencySymbol: 'FCFA',
  defaultMinStock: 5,
  preventNegativeStock: true,
};

// Conservé uniquement en secours si besoin hors API ; la source de vérité est PostgreSQL via Django.
export const FALLBACK_CATEGORIES = [];
export const FALLBACK_PRODUCTS = [];