import { BUSINESS } from './config.js';

function isAllowedGoogleHost(hostname) {
  const h = hostname.toLowerCase();
  return h === 'script.google.com' || h.endsWith('.googleusercontent.com');
}

export function demoConfirmation(orderId, totals, currency) {
  const rate = BUSINESS.exchangeRates[currency] || 1;
  return {
    success: true,
    orderId,
    mode: 'demo',
    currency,
    subtotalMAD: totals.subtotalMAD,
    deliveryMAD: totals.deliveryMAD,
    totalMAD: totals.totalMAD,
    displayTotal: Math.round(totals.totalMAD * rate * 100) / 100,
    exchangeRate: rate,
  };
}

export async function forwardToAppsScript(env, order) {
  const url = env.APPS_SCRIPT_URL;
  const secret = env.ORDER_API_SECRET;
  if (!url || !secret) return { ok: false, code: 'CONFIG_INCOMPLETE', status: 503 };
  let parsed;
  try {
    parsed = new URL(String(url));
  } catch {
    return { ok: false, code: 'CONFIG_INCOMPLETE', status: 503 };
  }
  if (parsed.protocol !== 'https:' || !isAllowedGoogleHost(parsed.hostname) || !parsed.pathname.endsWith('/exec')) {
    return { ok: false, code: 'CONFIG_INCOMPLETE', status: 503 };
  }
  const payload = {
    requestId: order.requestId,
    language: order.language,
    currency: order.currency,
    customer: order.customer,
    items: order.items,
    paymentMethod: order.paymentMethod,
    totalsMAD: { subtotalMAD: order.totalsMAD.subtotalMAD, deliveryMAD: order.totalsMAD.deliveryMAD, totalMAD: order.totalsMAD.totalMAD },
    secret,
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const first = await fetch(parsed.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'manual',
      signal: controller.signal,
    });
    let response = first;
    if (first.status >= 300 && first.status < 400) {
      const location = first.headers.get('location');
      if (!location) return { ok: false, code: 'BAD_REDIRECT', status: 502 };
      const redirectUrl = new URL(location, parsed.toString());
      if (!isAllowedGoogleHost(redirectUrl.hostname)) return { ok: false, code: 'BAD_REDIRECT', status: 502 };
      response = await fetch(redirectUrl.toString(), { method: 'GET', signal: controller.signal, redirect: 'follow' });
    }
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, code: 'BAD_UPSTREAM_RESPONSE', status: 502 };
    }
    if (!data || typeof data.success !== 'boolean') return { ok: false, code: 'BAD_UPSTREAM_RESPONSE', status: 502 };
    if (!data.success) return { ok: false, code: data.code || 'ORDER_NOT_CONFIRMED', status: 502 };
    if (typeof data.orderId !== 'string' || !data.orderId) return { ok: false, code: 'BAD_UPSTREAM_RESPONSE', status: 502 };
    return { ok: true, data };
  } catch (err) {
    if (err && err.name === 'AbortError') return { ok: false, code: 'UPSTREAM_TIMEOUT', status: 502 };
    return { ok: false, code: 'UPSTREAM_ERROR', status: 502 };
  } finally {
    clearTimeout(timer);
  }
}
