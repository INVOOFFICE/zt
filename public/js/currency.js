import { DEFAULT_CURRENCY, EXCHANGE_RATES, LOCALE_MAP, SUPPORTED_CURRENCIES, CURRENCY_DISPLAY, STORAGE_KEYS } from './config.js';

let currentCurrency = DEFAULT_CURRENCY;

export function getCurrency() {
  return currentCurrency;
}

export function setCurrency(cur) {
  if (!SUPPORTED_CURRENCIES.includes(cur)) return;
  currentCurrency = cur;
  try { localStorage.setItem(STORAGE_KEYS.currency, cur); } catch { /* ignore */ }
}

export function loadCurrencyFromStorage() {
  try {
    const c = localStorage.getItem(STORAGE_KEYS.currency);
    if (SUPPORTED_CURRENCIES.includes(c)) currentCurrency = c;
    else currentCurrency = DEFAULT_CURRENCY;
  } catch {
    currentCurrency = DEFAULT_CURRENCY;
  }
}

export function convertFromMAD(amountMAD) {
  const rate = EXCHANGE_RATES[currentCurrency] ?? 1;
  return amountMAD * rate;
}

export function formatMoneyFromMAD(amountMAD, lang) {
  const locale = LOCALE_MAP[lang] || 'fr-MA';
  const cur = currentCurrency;
  const converted = convertFromMAD(amountMAD);
  let value;
  if (cur === 'MAD') {
    value = new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Math.round(converted));
    return lang === 'ar' ? `${value} د.م.` : `${value} DH`;
  }
  const digits = cur === 'EUR' ? 2 : 2;
  value = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(
    cur === 'USD' ? Math.round(converted * 100) / 100 : Math.round(converted * 100) / 100
  );
  const sym = CURRENCY_DISPLAY[cur] || cur;
  if (cur === 'USD') return lang === 'ar' ? `${sym} ${value}` : `${value} ${sym}`;
  return `${value} ${sym}`;
}

export function getExchangeRate() {
  return EXCHANGE_RATES[currentCurrency] ?? 1;
}