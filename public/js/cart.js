import { products, productById } from './products.js';
import { STORAGE_KEYS } from './config.js';

let cart = {}; // { productId: qty }

export function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cart);
    const parsed = raw ? JSON.parse(raw) : {};
    cart = {};
    for (const p of products) {
      const q = parsed[p.id];
      if (Number.isInteger(q) && q > 0) cart[p.id] = Math.min(99, q);
    }
  } catch {
    cart = {};
  }
}

export function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  } catch { /* ignore */ }
}

export function getCart() {
  return cart;
}

export function getCartItems() {
  return products
    .filter((p) => cart[p.id])
    .map((p) => ({ product: p, qty: cart[p.id], lineTotalMAD: p.priceMAD * cart[p.id] }));
}

export function addToCart(productId, qty = 1) {
  const p = productById[productId];
  if (!p) return false;
  const next = Math.min(99, (cart[productId] || 0) + qty);
  cart[productId] = next;
  saveCart();
  return true;
}

export function setQty(productId, qty) {
  if (!productById[productId]) return;
  const q = Math.max(0, Math.min(99, Math.floor(Number(qty) || 0)));
  if (q <= 0) delete cart[productId];
  else cart[productId] = q;
  saveCart();
}

export function removeFromCart(productId) {
  delete cart[productId];
  saveCart();
}

export function clearCart() {
  cart = {};
  saveCart();
}

export function cartCount() {
  return Object.values(cart).reduce((a, b) => a + b, 0);
}

export function subtotalMAD() {
  return products.reduce((sum, p) => sum + (cart[p.id] || 0) * p.priceMAD, 0);
}