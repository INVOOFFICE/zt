const SHEET_ORDERS = 'Commandes';
const SHEET_ITEMS = 'Articles';
const ORDER_HEADERS = ['Référence commande', 'Date et heure', 'Request ID', 'Nom complet', 'Téléphone', 'Ville', 'Adresse', 'Note', 'Résumé des produits', 'Sous-total MAD', 'Livraison MAD', 'Total MAD', 'Devise sélectionnée', 'Taux de conversion', 'Total converti', 'Mode de paiement', 'Langue', 'Statut', 'Mode'];
const ITEM_HEADERS = ['Référence commande', 'Identifiant produit', 'Nom produit', 'Quantité', 'Prix unitaire MAD', 'Total article MAD'];
const DEFAULT_PRODUCTS = {
  'olive-250': { name: 'Huile d’olive 250 ml', priceMAD: 49 },
  'olive-500': { name: 'Huile d’olive 500 ml', priceMAD: 89 },
  'olive-1000': { name: 'Huile d’olive 1 L', priceMAD: 159 },
  'duo-discovery': { name: 'Duo découverte', priceMAD: 129 }
};
const DELIVERY_FEE_MAD = 25;
const EXCHANGE_RATES = { MAD: 1, EUR: 0.093, USD: 0.1 };

function props() {
  return PropertiesService.getScriptProperties();
}

function getProductCatalog() {
  const override = props().getProperty('PRODUCT_CATALOG');
  if (!override) return DEFAULT_PRODUCTS;
  try {
    const parsed = JSON.parse(override);
    return parsed && typeof parsed === 'object' ? parsed : DEFAULT_PRODUCTS;
  } catch (e) {
    return DEFAULT_PRODUCTS;
  }
}

function safeCell(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function setupSheets() {
  const id = props().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID is not configured');
  const ss = SpreadsheetApp.openById(id);
  ensureSheet(ss, SHEET_ORDERS, ORDER_HEADERS);
  ensureSheet(ss, SHEET_ITEMS, ITEM_HEADERS);
  return { ok: true, message: 'Sheets ready' };
}

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  const lastCol = sheet.getLastColumn();
  if (lastCol < headers.length) sheet.insertColumnsAfter(lastCol || 1, headers.length - (lastCol || 1));
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.getRange(1, 1, 1, headers.length).setBackground('#730d20');
  sheet.getRange(1, 1, 1, headers.length).setFontColor('#ffffff');
  sheet.autoResizeColumns(1, headers.length);
  return sheet;
}

function doGet(e) {
  return jsonResponse({ ok: true, service: 'zeyttun-orders', mode: 'ready' });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents || '{}');
  } catch (err) {
    return jsonResponse({ success: false, code: 'INVALID_JSON', message: 'Order not confirmed' });
  }
  if (!authenticateRequest(body)) {
    return jsonResponse({ success: false, code: 'UNAUTHORIZED', message: 'Order not confirmed' });
  }
  const checked = validateOrder(body);
  if (!checked.ok) {
    return jsonResponse({ success: false, code: checked.code, message: 'Order not confirmed' });
  }
  const totals = calculateOrderTotal(checked.items, checked.currency, body.totalsMAD);
  if (totals.mismatch) {
    return jsonResponse({ success: false, code: 'PRICE_MISMATCH', message: 'Prices changed, please confirm', totalsMAD: totals });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const existing = findByRequestId(checked.requestId);
    if (existing) {
      repairArticles(existing.reference, existing.items);
      return jsonResponse(existing.response);
    }
    const reference = generateOrderReference();
    const saved = saveOrder(reference, checked, totals);
    return jsonResponse(saved);
  } catch (err) {
    return jsonResponse({ success: false, code: 'ORDER_NOT_CONFIRMED', message: 'Order not confirmed' });
  } finally {
    lock.releaseLock();
  }
}

function authenticateRequest(body) {
  const expected = props().getProperty('ORDER_API_SECRET');
  if (!expected) return false;
  const provided = body && body.secret;
  if (typeof provided !== 'string' || provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < provided.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

function validateOrder(body) {
  if (!body || typeof body !== 'object') return { ok: false, code: 'INVALID_BODY' };
  const reqId = body.requestId;
  if (typeof reqId !== 'string' || !/^[A-Za-z0-9_-]{10,100}$/.test(reqId)) return { ok: false, code: 'INVALID_REQUEST_ID' };
  const customer = body.customer || {};
  if (!customer.name || String(customer.name).trim().length < 2) return { ok: false, code: 'INVALID_NAME' };
  if (!customer.city || String(customer.city).trim().length < 2) return { ok: false, code: 'INVALID_CITY' };
  if (!customer.address || String(customer.address).trim().length < 5) return { ok: false, code: 'INVALID_ADDRESS' };
  const phone = String(customer.phone || '').replace(/[\s\-().]/g, '');
  if (!/^\+?\d{9,15}$/.test(phone)) return { ok: false, code: 'INVALID_PHONE' };
  if (!['fr', 'en', 'ar'].includes(body.language)) return { ok: false, code: 'INVALID_LANGUAGE' };
  if (!['MAD', 'EUR', 'USD'].includes(body.currency)) return { ok: false, code: 'INVALID_CURRENCY' };
  if (body.paymentMethod !== 'cash_on_delivery') return { ok: false, code: 'INVALID_PAYMENT_METHOD' };
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) return { ok: false, code: 'INVALID_ITEMS' };
  const catalog = getProductCatalog();
  const clean = [];
  for (const it of body.items) {
    const p = catalog[it.productId];
    const q = Number(it.quantity);
    if (!p || !Number.isInteger(q) || q < 1 || q > 99) return { ok: false, code: 'INVALID_ITEM' };
    clean.push({ productId: it.productId, name: p.name, priceMAD: p.priceMAD, quantity: q });
  }
  return {
    ok: true,
    requestId: reqId,
    language: body.language,
    currency: body.currency,
    paymentMethod: body.paymentMethod,
    customer: {
      name: String(customer.name).trim(),
      phone: String(customer.phone).trim(),
      city: String(customer.city).trim(),
      address: String(customer.address).trim(),
      notes: String(customer.notes || '').trim()
    },
    items: clean
  };
}

function calculateOrderTotal(items, currency, clientTotals) {
  const subtotalMAD = items.reduce((s, i) => s + i.priceMAD * i.quantity, 0);
  const deliveryMAD = subtotalMAD > 0 ? DELIVERY_FEE_MAD : 0;
  const totalMAD = subtotalMAD + deliveryMAD;
  const rate = EXCHANGE_RATES[currency] || 1;
  const totalConverted = Math.round(totalMAD * rate * 100) / 100;
  if (clientTotals && typeof clientTotals.totalMAD === 'number') {
    const diff = Math.abs(clientTotals.totalMAD - totalMAD);
    if (diff > 0.009) return { mismatch: true, subtotalMAD, deliveryMAD, totalMAD, rate, totalConverted };
  }
  return { mismatch: false, subtotalMAD, deliveryMAD, totalMAD, rate, totalConverted };
}

function generateOrderReference() {
  const uuid = Utilities.getUuid().replace(/-/g, '').toUpperCase();
  return 'ZEY-' + uuid.slice(0, 8);
}

function findByRequestId(requestId) {
  const id = props().getProperty('SPREADSHEET_ID');
  const ss = SpreadsheetApp.openById(id);
  const sheet = ss.getSheetByName(SHEET_ORDERS);
  if (!sheet || sheet.getLastRow() < 2) return null;
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, ORDER_HEADERS.length).getValues();
  const rowIndex = data.findIndex((row) => String(row[2]) === requestId);
  if (rowIndex === -1) return null;
  const row = data[rowIndex];
  const items = getItemsForReference(String(row[0]));
  return {
    reference: String(row[0]),
    items: items,
    response: {
      success: true,
      orderId: String(row[0]),
      currency: String(row[12]),
      subtotalMAD: Number(row[9]),
      deliveryMAD: Number(row[10]),
      totalMAD: Number(row[11]),
      displayTotal: Number(row[14]),
      exchangeRate: Number(row[13]),
      mode: 'connected'
    }
  };
}

function getItemsForReference(reference) {
  const id = props().getProperty('SPREADSHEET_ID');
  const ss = SpreadsheetApp.openById(id);
  const sheet = ss.getSheetByName(SHEET_ITEMS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, ITEM_HEADERS.length).getValues();
  return data.filter((row) => String(row[0]) === reference).map((row) => ({
    productId: String(row[1]),
    name: String(row[2]),
    quantity: Number(row[3]),
    priceMAD: Number(row[4]),
    totalMAD: Number(row[5])
  }));
}

function repairArticles(reference, items) {
  if (!items || !items.length) return;
  const existing = getItemsForReference(reference);
  const key = (i) => `${i.productId}|${i.quantity}|${i.priceMAD}`;
  const seen = new Set(existing.map(key));
  const missing = items.filter((i) => !seen.has(key(i)));
  if (!missing.length) return;
  appendArticleRows(reference, missing);
}

function appendArticleRows(reference, items) {
  const id = props().getProperty('SPREADSHEET_ID');
  const ss = SpreadsheetApp.openById(id);
  const sheet = ensureSheet(ss, SHEET_ITEMS, ITEM_HEADERS);
  const rows = items.map((i) => [safeCell(reference), safeCell(i.productId), safeCell(i.name), i.quantity, i.priceMAD, i.priceMAD * i.quantity]);
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, ITEM_HEADERS.length).setValues(rows);
}

function saveOrder(reference, order, totals) {
  const id = props().getProperty('SPREADSHEET_ID');
  const ss = SpreadsheetApp.openById(id);
  const ordersSheet = ensureSheet(ss, SHEET_ORDERS, ORDER_HEADERS);
  const summary = order.items.map((i) => `${i.name} × ${i.quantity}`).join(', ');
  const mode = props().getProperty('MODE') || 'connected';
  const row = [
    safeCell(reference),
    safeCell(new Date().toISOString()),
    safeCell(order.requestId),
    safeCell(order.customer.name),
    safeCell(order.customer.phone),
    safeCell(order.customer.city),
    safeCell(order.customer.address),
    safeCell(order.customer.notes),
    safeCell(summary),
    totals.subtotalMAD,
    totals.deliveryMAD,
    totals.totalMAD,
    safeCell(order.currency),
    totals.rate,
    totals.totalConverted,
    safeCell(order.paymentMethod),
    safeCell(order.language),
    safeCell('Confirmée'),
    safeCell(mode)
  ];
  ordersSheet.getRange(ordersSheet.getLastRow() + 1, 1, 1, ORDER_HEADERS.length).setValues([row]);
  const phoneCell = ordersSheet.getRange(ordersSheet.getLastRow(), 5);
  phoneCell.setNumberFormat('@');
  appendArticleRows(reference, order.items);
  return {
    success: true,
    orderId: reference,
    currency: order.currency,
    subtotalMAD: totals.subtotalMAD,
    deliveryMAD: totals.deliveryMAD,
    totalMAD: totals.totalMAD,
    displayTotal: totals.totalConverted,
    exchangeRate: totals.rate,
    mode: 'connected'
  };
}
