export const PRODUCTS = {
  'olive-250': { id: 'olive-250', priceMAD: 49, category: 'oil' },
  'olive-500': { id: 'olive-500', priceMAD: 89, category: 'oil' },
  'olive-1000': { id: 'olive-1000', priceMAD: 159, category: 'oil' },
  'duo-discovery': { id: 'duo-discovery', priceMAD: 129, category: 'duo' },
};

export const BUSINESS = {
  defaultCurrency: 'MAD',
  currencies: ['MAD', 'EUR', 'USD'],
  exchangeRates: { MAD: 1, EUR: 0.093, USD: 0.1 },
  deliveryFeeMAD: 25,
  currencyDisplay: { MAD: 'DH', EUR: '€', USD: '$ US' },
  languages: ['fr', 'en', 'ar'],
};

export function isDemoMode(env) {
  return String(env?.DEMO_MODE ?? 'true').toLowerCase() !== 'false';
}
