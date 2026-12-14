import { BUSINESS, PRODUCTS } from './config.js';

export const MAX_BODY_BYTES = 8192;
export const MAX_QUANTITY = 99;

export function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  const v = phone.replace(/[\s\-().]/g, '');
  return /^(\+?\d{9,15})$/.test(v);
}

export function validateOrder(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { ok: false, code: 'INVALID_BODY' };
  const { requestId, language, currency, customer, items, paymentMethod, honeypot, expectedTotalMAD } = payload;
  if (honeypot && String(honeypot).trim() !== '') return { ok: false, code: 'REJECTED' };
  if (expectedTotalMAD != null && (typeof expectedTotalMAD !== 'number' || !Number.isFinite(expectedTotalMAD) || expectedTotalMAD < 0)) {
    return { ok: false, code: 'INVALID_EXPECTED_TOTAL' };
  }
  if (typeof requestId !== 'string' || !/^[A-Za-z0-9_-]{10,100}$/.test(requestId)) return { ok: false, code: 'INVALID_REQUEST_ID' };
  if (!BUSINESS.languages.includes(language)) return { ok: false, code: 'INVALID_LANGUAGE' };
  if (!BUSINESS.currencies.includes(currency)) return { ok: false, code: 'INVALID_CURRENCY' };
  if (paymentMethod !== 'cash_on_delivery') return { ok: false, code: 'INVALID_PAYMENT_METHOD' };
  if (!customer || typeof customer !== 'object') return { ok: false, code: 'INVALID_CUSTOMER' };
  const { name, phone, city, address, notes } = customer;
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 120) return { ok: false, code: 'INVALID_NAME' };
  if (typeof city !== 'string' || city.trim().length < 2 || city.length > 120) return { ok: false, code: 'INVALID_CITY' };
  if (typeof address !== 'string' || address.trim().length < 5 || address.length > 500) return { ok: false, code: 'INVALID_ADDRESS' };
  if (!isValidPhone(phone)) return { ok: false, code: 'INVALID_PHONE' };
  if (notes != null && (typeof notes !== 'string' || notes.length > 500)) return { ok: false, code: 'INVALID_NOTES' };
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) return { ok: false, code: 'INVALID_ITEMS' };
  const cleanItems = [];
  for (const it of items) {
    if (!it || typeof it !== 'object') return { ok: false, code: 'INVALID_ITEM' };
    const prod = PRODUCTS[it.productId];
    if (!prod) return { ok: false, code: 'UNKNOWN_PRODUCT' };
    const q = Number(it.quantity);
    if (!Number.isInteger(q) || q < 1 || q > MAX_QUANTITY) return { ok: false, code: 'INVALID_QUANTITY' };
    cleanItems.push({ productId: it.productId, quantity: q });
  }
  const ids = cleanItems.map((i) => i.productId);
  if (new Set(ids).size !== ids.length) return { ok: false, code: 'DUPLICATE_ITEM' };
  return {
    ok: true,
    value: {
      requestId,
      language,
      currency,
      paymentMethod,
      expectedTotalMAD: typeof expectedTotalMAD === 'number' ? expectedTotalMAD : null,
      customer: {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        notes: typeof notes === 'string' ? notes.trim() : '',
      },
      items: cleanItems,
    },
  };
}

export function calculateTotals(items) {
  const subtotalMAD = items.reduce((sum, it) => sum + PRODUCTS[it.productId].priceMAD * it.quantity, 0);
  const deliveryMAD = subtotalMAD > 0 ? BUSINESS.deliveryFeeMAD : 0;
  const totalMAD = subtotalMAD + deliveryMAD;
  return { subtotalMAD, deliveryMAD, totalMAD };
}
