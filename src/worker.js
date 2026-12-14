import { BUSINESS, isDemoMode } from './config.js';
import { MAX_BODY_BYTES, calculateTotals, validateOrder } from './validation.js';
import { demoConfirmation, forwardToAppsScript } from './orders.js';

const hitCounts = new Map();

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function error(status, code, message, extraHeaders = {}) {
  return json({ success: false, code, message }, status, extraHeaders);
}

function publicConfig(env) {
  const demo = isDemoMode(env);
  return {
    demoMode: demo,
    defaultCurrency: BUSINESS.defaultCurrency,
    currencies: BUSINESS.currencies,
    exchangeRates: BUSINESS.exchangeRates,
    currencyDisplay: BUSINESS.currencyDisplay,
    deliveryFeeMAD: BUSINESS.deliveryFeeMAD,
    supportedLanguages: BUSINESS.languages,
    whatsappNumber: '',
    email: '',
    phone: '',
  };
}

function requestHostAllowed(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function rateLimited(request) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const entry = hitCounts.get(ip) || { count: 0, reset: now + windowMs };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + windowMs;
  }
  entry.count += 1;
  hitCounts.set(ip, entry);
  if (hitCounts.size > 5000) hitCounts.clear();
  return entry.count > 15;
}

async function handleOrders(request, env) {
  if (request.method !== 'POST') {
    return error(405, 'METHOD_NOT_ALLOWED', 'Use POST', { Allow: 'POST' });
  }
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return error(415, 'UNSUPPORTED_MEDIA_TYPE', 'JSON body required');
  }
  if (!requestHostAllowed(request)) {
    return error(403, 'FORBIDDEN_ORIGIN', 'Request origin not allowed');
  }
  if (rateLimited(request)) {
    return error(429, 'RATE_LIMITED', 'Too many requests');
  }
  const raw = await request.text();
  const encoder = new TextEncoder();
  if (encoder.encode(raw).byteLength > MAX_BODY_BYTES) {
    return error(413, 'PAYLOAD_TOO_LARGE', 'Request too large');
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return error(400, 'INVALID_JSON', 'Invalid JSON body');
  }
  const checked = validateOrder(payload);
  if (!checked.ok) {
    const map = {
      INVALID_BODY: 400, INVALID_REQUEST_ID: 400, INVALID_LANGUAGE: 400, INVALID_CURRENCY: 400,
      INVALID_PAYMENT_METHOD: 400, INVALID_CUSTOMER: 400, INVALID_NAME: 400, INVALID_CITY: 400,
      INVALID_ADDRESS: 400, INVALID_PHONE: 400, INVALID_NOTES: 400, INVALID_ITEMS: 400,
      INVALID_ITEM: 400, UNKNOWN_PRODUCT: 400, INVALID_QUANTITY: 400, DUPLICATE_ITEM: 400,
      REJECTED: 400, INVALID_JSON: 400,
    };
    return error(map[checked.code] || 400, checked.code, 'Invalid order data');
  }
  const totalMAD = calculateTotals(checked.value.items);
  if (checked.value.expectedTotalMAD != null && Math.abs(checked.value.expectedTotalMAD - totalMAD.totalMAD) > 0.009) {
    return json({
      success: false,
      code: 'PRICE_MISMATCH',
      message: 'Prices changed, please confirm',
      totalsMAD: totalMAD,
    }, 409);
  }
  const order = { ...checked.value, totalsMAD: totalMAD };
  if (isDemoMode(env)) {
    const ref = `ZEY-DEMO-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    return json(demoConfirmation(ref, totalMAD, order.currency));
  }
  const result = await forwardToAppsScript(env, order);
  if (!result.ok) return error(result.status || 502, result.code, 'Order could not be confirmed');
  return json(result.data, 200);
}

async function handleApi(request, env, url) {
  const path = url.pathname;
  if (path === '/api/health') {
    if (request.method !== 'GET') return error(405, 'METHOD_NOT_ALLOWED', 'Use GET', { Allow: 'GET' });
    return json({ ok: true, service: 'zeyttun-api', mode: isDemoMode(env) ? 'demo' : 'connected', time: new Date().toISOString() });
  }
  if (path === '/api/config') {
    if (request.method !== 'GET') return error(405, 'METHOD_NOT_ALLOWED', 'Use GET', { Allow: 'GET' });
    return json(publicConfig(env));
  }
  if (path === '/api/orders') return handleOrders(request, env);
  return error(404, 'NOT_FOUND', 'API route not found');
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/api/')) return handleApi(request, env, url);
      if (env.ASSETS && typeof env.ASSETS.fetch === 'function') return env.ASSETS.fetch(request);
      return new Response('Not Found', { status: 404 });
    } catch {
      return error(500, 'INTERNAL_ERROR', 'Internal error');
    }
  },
};
