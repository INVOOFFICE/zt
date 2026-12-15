import { SUPPORTED_LANGS, SUPPORTED_CURRENCIES, STORAGE_KEYS, appConfig, applyPublicConfig } from './config.js';
import { translations } from './translations.js';
import { products } from './products.js';
import { loadCart, saveCart, getCartItems, addToCart, setQty, removeFromCart, clearCart, cartCount, subtotalMAD } from './cart.js';
import { loadCurrencyFromStorage, setCurrency, getCurrency, formatMoneyFromMAD } from './currency.js';
import { fetchConfig, submitOrder } from './api.js';
import { initCheckout } from './checkout.js';
import { initAnimations } from './animations.js';

let lang = 'fr';
let filter = 'all';
let toastTimer = null;
let lastFocusBeforeDrawer = null;
let navTargets = [];
let heroVideoApi = null;

const $ = (id) => document.getElementById(id);

function t(key) {
  return translations[key]?.[lang] ?? key;
}

function productName(p) {
  const map = { 'olive-250': 'productOlive250', 'olive-500': 'productOlive500', 'olive-1000': 'productOlive1000', 'duo-discovery': 'productDuo' };
  return t(map[p.id] || 'productOlive250');
}

function productSize(p) {
  const map = { 'olive-250': 'size250', 'olive-500': 'size500', 'olive-1000': 'size1000', 'duo-discovery': 'sizeDuo' };
  return t(map[p.id] || 'size250');
}

function productDesc(p) {
  const map = { 'olive-250': 'desc250', 'olive-500': 'desc500', 'olive-1000': 'desc1000', 'duo-discovery': 'descDuo' };
  return t(map[p.id] || 'desc250');
}

function productTag(p) {
  const map = { 'olive-250': 'tag250', 'olive-500': 'tag500', 'olive-1000': 'tag1000', 'duo-discovery': 'tagDuo' };
  return t(map[p.id] || 'tag250');
}

function moneyMAD(mad) {
  return formatMoneyFromMAD(mad, lang);
}

function applyI18n() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('pageTitle');
  const langSel = $('langSelect');
  const curSel = $('currencySelect');
  if (langSel) langSel.value = lang;
  if (curSel) curSel.value = getCurrency();
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key && translations[key]) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    if (key && translations[key]) el.setAttribute('aria-label', t(key));
  });
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    const key = el.getAttribute('data-i18n-alt');
    if (key && translations[key]) el.alt = t(key);
  });
  heroVideoApi?.syncLabels();
}

function setLang(next) {
  if (!SUPPORTED_LANGS.includes(next)) return;
  lang = next;
  try { localStorage.setItem(STORAGE_KEYS.lang, lang); } catch {}
  applyI18n();
  renderProducts();
  renderCart();
  renderJournal();
  renderFaq();
  renderCheckoutIfOpen();
  updateMetaDynamic();
}

function setCurrencyNext(cur) {
  if (!SUPPORTED_CURRENCIES.includes(cur)) return;
  setCurrency(cur);
  const curSel = $('currencySelect');
  if (curSel) curSel.value = cur;
  renderProducts();
  renderCart();
  renderCheckoutIfOpen();
}

function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2400);
}

function qtyControl(product, scope, value, productId) {
  return `<div class="qty" data-scope="${scope}" data-qty-value="${value}"><button type="button" class="qty__btn" data-qty-action="dec" data-scope="${scope}" data-pid="${productId}" aria-label="${t('decreaseQty')}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14"/></svg></button><span class="qty__value" aria-live="polite">${value}</span><button type="button" class="qty__btn" data-qty-action="inc" data-scope="${scope}" data-pid="${productId}" aria-label="${t('increaseQty')}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg></button></div>`;
}

function renderProducts() {
  const grid = $('productGrid');
  if (!grid) return;
  const list = products.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'oil') return p.category === 'oil';
    if (filter === 'duo') return p.category === 'duo';
    return true;
  });
  if (!list.length) {
    grid.innerHTML = `<p class="lede">${t('noResults')}</p>`;
    return;
  }
  grid.innerHTML = list
    .map((p) => {
      const name = productName(p);
      const size = productSize(p);
      return `<article class="product-card reveal is-visible">
        <button type="button" class="product-card__media" data-detail="${p.id}" aria-label="${t('viewDetail')}: ${name} ${size}">
          <span class="product-card__badge">${productTag(p)}</span>
          <img src="${p.image}" alt="${name} Zeyttun ${size}" loading="lazy" width="1200" height="1500">
          <span class="product-card__zoom" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.8-3.8M11 8v6M8 11h6"/></svg>
          </span>
        </button>
        <div class="product-card__body">
          <h3 class="product-card__name">${name}</h3>
          <p class="product-card__format">${size}</p>
          <p class="product-card__desc">${productDesc(p)}</p>
          <div class="product-card__meta">
            <span class="product-card__price">${moneyMAD(p.priceMAD)}</span>
          </div>
          <div class="product-card__actions">
            ${qtyControl(p, 'card', 1, p.id)}
            <button type="button" class="btn btn--primary product-card__add" data-add="${p.id}">
              <span>${t('addToCart')}</span>
              <svg class="btn__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
            </button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function renderCart() {
  const itemsEl = $('cartItems');
  const countEl = $('cartCount');
  const subtotalEl = $('cartSubtotal');
  const shippingEl = $('cartShipping');
  const totalEl = $('cartTotal');
  if (!itemsEl || !countEl) return;
  saveCart();
  const count = cartCount();
  countEl.textContent = String(count);
  const items = getCartItems();
  const sub = subtotalMAD();
  if (subtotalEl) subtotalEl.textContent = moneyMAD(sub);
  const shippingMAD = sub > 0 ? appConfig.deliveryFeeMAD : 0;
  if (shippingEl) shippingEl.textContent = moneyMAD(shippingMAD);
  if (totalEl) totalEl.textContent = moneyMAD(sub + shippingMAD);
  const checkoutBtn = $('checkoutBtn');
  if (checkoutBtn) checkoutBtn.disabled = count === 0;
  if (!items.length) {
    itemsEl.innerHTML = `<div class="drawer__empty"><p>${t('cartEmpty')}</p><button type="button" class="btn btn--outline" data-action="continue-shopping">${t('cartContinue')}</button></div>`;
    return;
  }
  itemsEl.innerHTML = items
    .map(({ product, qty }) => {
      return `<div class="cart-row">
        <img class="cart-row__img" src="${product.image}" alt="">
        <div class="cart-row__info">
          <h3>${productName(product)}</h3>
          <p>${productSize(product)} · ${moneyMAD(product.priceMAD * qty)}</p>
          ${qtyControl(product, 'cart', qty, product.id)}
        </div>
        <button type="button" class="cart-row__remove" data-remove="${product.id}" aria-label="${t('removeItem')}">×</button>
      </div>`;
    })
    .join('');
}

function renderJournal() {
  const el = $('journalGrid');
  if (!el) return;
  const items = [
    { n: '01', title: t('journal1Title'), img: './assets/images/journal-1.webp' },
    { n: '02', title: t('journal2Title'), img: './assets/images/journal-2.webp' },
    { n: '03', title: t('journal3Title'), img: './assets/images/journal-3.webp' },
  ];
  el.innerHTML = items
    .map(
      (it) => `<article class="journal-card">
        <img class="journal-card__img" src="${it.img}" alt="${it.title}" loading="lazy">
        <div class="journal-card__body">
          <span class="journal-card__num">${it.n} / ZEYTTUN</span>
          <h3 class="journal-card__title">${it.title}</h3>
          <button type="button" class="journal-card__link" data-journal="${it.n}">${t('journalRead')} <span aria-hidden="true">→</span></button>
        </div>
      </article>`
    )
    .join('');
}

function renderFaq() {
  const el = $('faqList');
  if (!el) return;
  const faqs = [
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') },
    { q: t('faq4Q'), a: t('faq4A') },
  ];
  el.innerHTML = faqs.map((f) => `<details class="faq-item"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('');
}

function updateMetaDynamic() {
  // dynamic bits if needed
}

function openDrawer() {
  lastFocusBeforeDrawer = document.activeElement;
  $('drawer').classList.add('is-open');
  $('overlay').classList.add('is-open');
  $('drawer').setAttribute('aria-hidden', 'false');
  $('drawer').removeAttribute('inert');
  document.body.classList.add('no-scroll');
  $('closeDrawerBtn')?.focus();
}

function closeDrawer() {
  $('drawer').classList.remove('is-open');
  $('overlay').classList.remove('is-open');
  $('drawer').setAttribute('aria-hidden', 'true');
  $('drawer').setAttribute('inert', '');
  document.body.classList.remove('no-scroll');
  if (lastFocusBeforeDrawer && typeof lastFocusBeforeDrawer.focus === 'function') lastFocusBeforeDrawer.focus();
}
function setMenuOpen(open) {
  const links = $('navLinks');
  const btn = $('mobileMenuBtn');
  links?.classList.toggle('is-open', open);
  btn?.setAttribute('aria-expanded', String(open));
}

function collectNavTargets() {
  navTargets = [...document.querySelectorAll('.nav__links a[href^="#"]')]
    .map((link) => ({ link, target: document.querySelector(link.getAttribute('href')) }))
    .filter((entry) => entry.target);
}

function updateActiveNav() {
  if (!navTargets.length) return;
  const marker = window.innerWidth <= 960 ? 140 : 170;
  let activeId = navTargets[0].target.id;
  navTargets.forEach(({ target }) => {
    const rect = target.getBoundingClientRect();
    if (rect.top <= marker && rect.bottom > marker) activeId = target.id;
  });
  navTargets.forEach(({ link }) => {
    if (link.getAttribute('href') === `#${activeId}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function openModal(html, title) {
  const dlg = $('infoDialog');
  const body = $('dialogBody');
  const titleEl = $('dialogTitle');
  if (!dlg || !body || !titleEl) return;
  titleEl.textContent = title || '';
  body.innerHTML = html;
  dlg.showModal();
}

function closeModal() {
  const dlg = $('infoDialog');
  if (dlg?.open) dlg.close();
}

function showProductDetail(productId) {
  const p = products.find((x) => x.id === productId);
  if (!p) return;
  const related = products.filter((x) => x.id !== p.id).slice(0, 2);
  const name = productName(p);
  const size = productSize(p);
  const html = `
    <div class="product-detail">
      <div class="product-detail__media">
        <img class="dialog__media" src="${p.image}" alt="${name} Zeyttun ${size}" width="1200" height="900" loading="lazy">
      </div>
      <div class="product-detail__copy">
        <p class="collection-intro__eyebrow">${productTag(p)}</p>
        <p class="product-detail__name">${name}</p>
        <p class="product-detail__size">${size}</p>
        <p class="product-detail__price">${moneyMAD(p.priceMAD)}</p>
        <p class="dialog__text">${productDesc(p)}</p>
        <p class="dialog__note">${t('trustNote')}</p>
        <div class="product-detail__actions">
          <button type="button" class="btn btn--primary" data-add-detail="${p.id}">
            <span>${t('addToCart')}</span>
            <svg class="btn__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
          </button>
        </div>
        <div class="product-detail__related">
          <p class="product-detail__related-label">${t('footerDiscover')}</p>
          <div class="product-detail__related-list">
            ${related.map((r) => `<button type="button" class="product-detail__related-link" data-detail-alternate="${r.id}"><span>${productName(r)} · ${productSize(r)}</span><span>${moneyMAD(r.priceMAD)}</span></button>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  openModal(html, name);
}

function showJournalModal(n) {
  const map = {
    '01': { title: t('journal1Title'), text: lang === 'ar' ? 'حمّصوا الخبز، أضيفوا زيت الزيتون ورشة ملح وطماطم طازجة.' : lang === 'en' ? 'Toast bread, add olive oil, a pinch of salt and fresh tomatoes.' : 'Faites griller du pain, ajoutez un filet d’huile d’olive, une pincée de sel et des tomates fraîches.' },
    '02': { title: t('journal2Title'), text: lang === 'ar' ? 'اخلطوا الطماطم والخيار والزيتون وتبّلوا بزيت الزيتون والليمون والأعشاب.' : lang === 'en' ? 'Mix tomatoes, cucumber, olives, dress with olive oil, lemon and herbs.' : 'Mélangez tomates, concombre, olives, assaisonnez d’huile d’olive, citron et herbes.' },
    '03': { title: t('journal3Title'), text: lang === 'ar' ? 'أضيفوا رشّة من زيت الزيتون على الحساء أو الخضار قبل التقديم.' : lang === 'en' ? 'Finish soups or warm vegetables with a drizzle of olive oil before serving.' : 'Ajoutez un filet d’huile d’olive sur une soupe ou des légumes chauds juste avant de servir.' },
  };
  const item = map[n];
  if (!item) return;
  openModal(`<p class="dialog__text">${item.text}</p>`, item.title);
}

let checkout;

function renderCheckoutIfOpen() {
  checkout?.refresh();
}

function openCheckout() {
  checkout?.open();
}

function bindEvents() {
  $('langSelect')?.addEventListener('change', (e) => setLang(e.target.value));
  $('currencySelect')?.addEventListener('change', (e) => setCurrencyNext(e.target.value));
  $('openDrawerBtn')?.addEventListener('click', openDrawer);
  $('closeDrawerBtn')?.addEventListener('click', closeDrawer);
  $('overlay')?.addEventListener('click', () => { closeDrawer(); checkout?.setOpen(false); });
  $('checkoutBtn')?.addEventListener('click', openCheckout);
  $('dialogCloseBtn')?.addEventListener('click', () => { checkout?.setOpen(false); closeModal(); });
  $('infoDialog')?.addEventListener('click', (ev) => {
    if (ev.target === $('infoDialog')) { checkout?.setOpen(false); closeModal(); }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, a[data-wa]');
    const wa = e.target.closest('[data-wa]');
    if (wa) {
      e.preventDefault();
      const num = window.__ZEYTTUN_WA__ || '';
      if (!num) { showToast(t('whatsappUnavailable')); return; }
      window.open(`https://wa.me/${num}`, '_blank', 'noopener');
      return;
    }
    const filterBtn = e.target.closest('[data-filter]');
    if (filterBtn) {
      filter = filterBtn.dataset.filter || 'all';
      document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === filterBtn)));
      renderProducts();
      return;
    }
    const detailBtn = e.target.closest('[data-detail]');
    if (detailBtn) { showProductDetail(detailBtn.dataset.detail); return; }
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) {
      const pid = addBtn.dataset.add;
      const qty = Number(addBtn.closest('.product-card')?.querySelector('.qty__value')?.textContent || 1);
      if (addToCart(pid, qty)) { renderCart(); showToast(t('addedToCart')); openDrawer(); }
      return;
    }
    const addDetail = e.target.closest('[data-add-detail]');
    if (addDetail) {
      if (addToCart(addDetail.dataset.addDetail, 1)) { renderCart(); showToast(t('addedToCart')); closeModal(); checkout?.setOpen(false); openDrawer(); }
      return;
    }
    const qtyBtn = e.target.closest('[data-qty-action]');
    if (qtyBtn) {
      const pid = qtyBtn.dataset.pid;
      const action = qtyBtn.dataset.qtyAction;
      const scope = qtyBtn.dataset.scope;
      const qtyWrap = qtyBtn.closest('.qty');
      const qtyValue = qtyWrap?.querySelector('.qty__value');
      if (scope === 'card') {
        const current = Number(qtyValue?.textContent || 1);
        const next = Math.min(99, Math.max(1, current + (action === 'inc' ? 1 : -1)));
        if (qtyValue) qtyValue.textContent = String(next);
        qtyWrap?.setAttribute('data-qty-value', String(next));
        return;
      }
      const items = getCartItems();
      const current = items.find((i) => i.product.id === pid)?.qty || 0;
      const next = action === 'inc' ? current + 1 : current - 1;
      setQty(pid, next);
      renderCart();
      return;
    }
    const removeBtn = e.target.closest('[data-remove]');
    if (removeBtn) { removeFromCart(removeBtn.dataset.remove); renderCart(); return; }
    const cont = e.target.closest('[data-action="continue-shopping"]');
    if (cont) { closeDrawer(); return; }
    const alt = e.target.closest('[data-detail-alternate]');
    if (alt) { showProductDetail(alt.dataset.detailAlternate); return; }
    const jbtn = e.target.closest('[data-journal]');
    if (jbtn) { showJournalModal(jbtn.dataset.journal); return; }
    if (!e.target.closest('.nav__links, #mobileMenuBtn') && $('navLinks')?.classList.contains('is-open')) setMenuOpen(false);
    if (e.target.closest('#mobileMenuBtn')) {
      setMenuOpen(!$('navLinks')?.classList.contains('is-open'));
      return;
    }
    if (e.target.closest('.nav__links a')) setMenuOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('drawer').classList.contains('is-open')) closeDrawer();
    if ($('navLinks')?.classList.contains('is-open')) {
      setMenuOpen(false);
      $('mobileMenuBtn')?.focus();
    }
  });

  window.addEventListener('scroll', () => {
    const nav = $('siteNav');
    if (!nav) return;
    nav.classList.toggle('is-scrolled', window.scrollY > 30);
    updateActiveNav();
  }, { passive: true });
}


function initHeroVideo() {
  const media = document.querySelector('.hero__media');
  const video = media?.querySelector('[data-hero-video]');
  const toggle = media?.querySelector('[data-hero-toggle]');
  if (!media || !video || !toggle) return null;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  video.autoplay = !reduceMotion;
  if (reduceMotion) pauseVideoStatic();
  let inView = true;
  let pageVisible = !document.hidden;
  let userPaused = reduceMotion;
  let failed = false;

  function pauseVideoStatic() { if (!video.paused) { try { video.pause(); } catch {} } }
  function syncLabels() {
    const paused = !!video.paused || userPaused;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? t('heroPlayLabel') : t('heroPauseLabel'));
  }
  function pauseVideo() { if (!video.paused) { try { video.pause(); } catch {} } media.classList.add('is-paused'); syncLabels(); }
  function playVideo() {
    if (failed || !inView || !pageVisible || userPaused || reduceMotion) return;
    const p = video.play();
    if (p && typeof p.then === 'function') {
      p.then(() => media.classList.remove('is-paused')).catch(() => {
        failed = true;
        media.classList.add('is-failed');
        video.removeAttribute('src');
        video.load();
        syncLabels();
      });
    } else {
      media.classList.remove('is-paused');
    }
  }

  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    if (userPaused) pauseVideo();
    else playVideo();
    syncLabels();
  });
  video.addEventListener('play', () => { media.classList.remove('is-paused'); if (!userPaused) syncLabels(); });
  video.addEventListener('pause', () => { media.classList.add('is-paused'); syncLabels(); });
  video.addEventListener('error', () => { failed = true; media.classList.add('is-failed'); video.removeAttribute('src'); video.load(); syncLabels(); });

  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    if (!pageVisible) pauseVideo();
    else playVideo();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target !== media) return;
        inView = entry.isIntersecting;
        if (!inView) pauseVideo();
        else playVideo();
      });
    }, { threshold: 0.25 });
    io.observe(media);
  }

  if (!reduceMotion) {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => playVideo(), { timeout: 1000 });
    } else {
      window.setTimeout(playVideo, 120);
    }
  }
  syncLabels();
  return { syncLabels };
}
async function init() {
  try {
    applyPublicConfig(await fetchConfig());
  } catch {}
  loadCurrencyFromStorage();
  loadCart();
  try {
    const storedLang = localStorage.getItem(STORAGE_KEYS.lang);
    if (SUPPORTED_LANGS.includes(storedLang)) lang = storedLang;
  } catch {}
  applyI18n();
  renderProducts();
  renderCart();
  renderJournal();
  renderFaq();
  checkout = initCheckout({
    $,
    t,
    getCartItems,
    subtotalMAD,
    moneyMAD,
    productName,
    getCurrency,
    getLang: () => lang,
    getDemoMode: () => appConfig.demoMode,
    getDeliveryFee: () => appConfig.deliveryFeeMAD,
    submitOrder,
    showToast,
    openModal,
    closeModal,
    openDrawer,
    closeDrawer,
    clearCart,
    renderCart,
  });
  bindEvents();
  collectNavTargets();
  updateActiveNav();
  heroVideoApi = initHeroVideo();
  initAnimations();
  const waBtn = $('waFloat');
  if (waBtn && !window.__ZEYTTUN_WA__) waBtn.classList.add('is-hidden');
}

init();

