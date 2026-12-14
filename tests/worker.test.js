import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const env = { DEMO_MODE: 'true', DEFAULT_CURRENCY: 'MAD' };

function request(path, options = {}) {
  return new Request(`https://zeyttun-demo.example.workers.dev${path}`, options);
}

test('GET /api/health returns ok with no secrets', async () => {
  const res = await worker.fetch(request('/api/health'), env);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.mode, 'demo');
  assert.equal(JSON.stringify(data).includes('APPS_SCRIPT_URL'), false);
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('GET /api/config returns public config only', async () => {
  const res = await worker.fetch(request('/api/config'), env);
  const data = await res.json();
  assert.equal(data.demoMode, true);
  assert.equal(data.defaultCurrency, 'MAD');
  assert.deepEqual(data.currencies, ['MAD', 'EUR', 'USD']);
  assert.equal(data.deliveryFeeMAD, 25);
  assert.equal(data.whatsappNumber, '');
});

test('unknown api route returns 404 JSON', async () => {
  const res = await worker.fetch(request('/api/nope'), env);
  assert.equal(res.status, 404);
  const data = await res.json();
  assert.equal(data.code, 'NOT_FOUND');
});

test('method not allowed returns 405', async () => {
  const res = await worker.fetch(request('/api/orders', { method: 'GET' }), env);
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'POST');
});

test('rejects non-json content type', async () => {
  const res = await worker.fetch(request('/api/orders', { method: 'POST', body: 'x', headers: { 'content-type': 'text/plain' } }), env);
  assert.equal(res.status, 415);
});

test('validates price mismatch and returns authoritative totals', async () => {
  const body = {
    requestId: 'req_test_1234567890',
    language: 'fr',
    currency: 'MAD',
    customer: { name: 'Client Test', phone: '+212600000000', city: 'Tanger', address: '12 rue de test' },
    items: [{ productId: 'olive-250', quantity: 2 }],
    paymentMethod: 'cash_on_delivery',
    expectedTotalMAD: 1,
  };
  const res = await worker.fetch(request('/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }), env);
  assert.equal(res.status, 409);
  const data = await res.json();
  assert.equal(data.code, 'PRICE_MISMATCH');
  assert.equal(data.totalsMAD.totalMAD, 123);
});

test('demo order returns confirmation without upstream', async () => {
  const body = {
    requestId: 'req_ok_1234567890',
    language: 'fr',
    currency: 'MAD',
    customer: { name: 'Client Test', phone: '0612345678', city: 'Tanger', address: '12 rue de test' },
    items: [{ productId: 'olive-250', quantity: 2 }, { productId: 'duo-discovery', quantity: 1 }],
    paymentMethod: 'cash_on_delivery',
  };
  const res = await worker.fetch(request('/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }), env);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.match(data.orderId, /^ZEY-DEMO-/);
  assert.equal(data.subtotalMAD, 227);
  assert.equal(data.deliveryMAD, 25);
  assert.equal(data.totalMAD, 252);
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('rejects bad product and honeypot', async () => {
  const base = {
    requestId: 'req_bad_1234567890',
    language: 'fr',
    currency: 'MAD',
    customer: { name: 'Client Test', phone: '0612345678', city: 'Tanger', address: '12 rue de test' },
    items: [{ productId: 'unknown', quantity: 1 }],
    paymentMethod: 'cash_on_delivery',
  };
  const r1 = await worker.fetch(request('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(base) }), env);
  assert.equal(r1.status, 400);
  assert.equal((await r1.json()).code, 'UNKNOWN_PRODUCT');
  const r2 = await worker.fetch(request('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...base, honeypot: 'bot' }) }), env);
  assert.equal(r2.status, 400);
  assert.equal((await r2.json()).code, 'REJECTED');
});

test('connected mode with missing config returns 503', async () => {
  const body = {
    requestId: 'req_cfg_1234567890',
    language: 'fr',
    currency: 'MAD',
    customer: { name: 'Client Test', phone: '0612345678', city: 'Tanger', address: '12 rue de test' },
    items: [{ productId: 'olive-250', quantity: 1 }],
    paymentMethod: 'cash_on_delivery',
  };
  const res = await worker.fetch(request('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), { DEMO_MODE: 'false' });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).code, 'CONFIG_INCOMPLETE');
});
