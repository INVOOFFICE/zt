export const DEMO_MODE = true;
export const DEFAULT_CURRENCY = 'MAD';
export const SUPPORTED_LANGS = ['fr', 'en', 'ar'];
export const SUPPORTED_CURRENCIES = ['MAD', 'EUR', 'USD'];
export const CURRENCY_DISPLAY = { MAD: 'DH', EUR: '€', USD: '$ US' };
export const EXCHANGE_RATES = { MAD: 1, EUR: 0.093, USD: 0.1 };
export const LOCALE_MAP = { fr: 'fr-MA', en: 'en-GB', ar: 'ar-MA' };
export const STORAGE_KEYS = { lang: 'zeyttun_lang_v7', currency: 'zeyttun_currency_v7', cart: 'zeyttun_cart_v7' };

export const appConfig = { demoMode: DEMO_MODE, deliveryFeeMAD: 25 };

export function applyPublicConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') return;
  if (typeof cfg.demoMode === 'boolean') appConfig.demoMode = cfg.demoMode;
  if (typeof cfg.deliveryFeeMAD === 'number' && Number.isFinite(cfg.deliveryFeeMAD) && cfg.deliveryFeeMAD >= 0) {
    appConfig.deliveryFeeMAD = cfg.deliveryFeeMAD;
  }
  if (Array.isArray(cfg.supportedLanguages) && cfg.supportedLanguages.length) {
    SUPPORTED_LANGS.splice(0, SUPPORTED_LANGS.length, ...cfg.supportedLanguages);
  }
  if (Array.isArray(cfg.currencies) && cfg.currencies.length) {
    SUPPORTED_CURRENCIES.splice(0, SUPPORTED_CURRENCIES.length, ...cfg.currencies);
  }
  if (cfg.exchangeRates && typeof cfg.exchangeRates === 'object') {
    for (const [code, rate] of Object.entries(cfg.exchangeRates)) {
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) EXCHANGE_RATES[code] = rate;
    }
  }
  if (cfg.currencyDisplay && typeof cfg.currencyDisplay === 'object') {
    for (const [code, label] of Object.entries(cfg.currencyDisplay)) {
      if (typeof label === 'string' && label) CURRENCY_DISPLAY[code] = label;
    }
  }
}
