function esc(value) {
  return String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function initCheckout(deps) {
  const {
    $, t, getCartItems, subtotalMAD, moneyMAD, productName, getCurrency, getLang,
    getDemoMode, getDeliveryFee, submitOrder, showToast, openModal, closeModal,
    openDrawer, closeDrawer, clearCart, renderCart,
  } = deps;
  let isOpen = false;

  function validatePhone(value) {
    return /^(\+?\d{9,15})$/.test(String(value || '').replace(/[\s\-().]/g, ''));
  }

  function totals() {
    const sub = subtotalMAD();
    const shipping = sub > 0 ? getDeliveryFee() : 0;
    return { sub, shipping, total: sub + shipping };
  }

  function render(container, values = {}) {
    const items = getCartItems();
    const { sub, shipping, total } = totals();
    const lines = items.map((i) => `<li>${productName(i.product)} × ${i.qty} — ${moneyMAD(i.lineTotalMAD)}</li>`).join('');
    container.innerHTML = `
      <p class="dialog__text">${t('checkoutIntro')}</p>
      <p class="dialog__text" style="font-size:12px">${t('checkoutPrivacy')}</p>
      <form id="checkoutForm" class="checkout-form" novalidate>
        <label>${t('checkoutName')}<input name="name" type="text" autocomplete="name" required maxlength="120" value="${esc(values.name)}"></label>
        <div class="checkout-error" data-err="name"></div>
        <label>${t('checkoutPhone')}<input name="phone" type="tel" autocomplete="tel" required maxlength="30" value="${esc(values.phone)}"></label>
        <div class="checkout-error" data-err="phone"></div>
        <label>${t('checkoutCity')}<input name="city" type="text" autocomplete="address-level2" required maxlength="120" value="${esc(values.city)}"></label>
        <div class="checkout-error" data-err="city"></div>
        <label>${t('checkoutAddress')}<textarea name="address" autocomplete="street-address" required maxlength="500">${esc(values.address)}</textarea></label>
        <div class="checkout-error" data-err="address"></div>
        <label>${t('checkoutNotes')}<textarea name="notes" maxlength="500">${esc(values.notes)}</textarea></label>
        <fieldset>
          <legend>${t('trustPayment')}</legend>
          <div class="radio-row"><label><input type="radio" name="paymentMethod" value="cash_on_delivery" checked> ${t('trustPayment')}</label></div>
        </fieldset>
        <div class="checkout-summary">
          <ul class="checkout-success__list">${lines || ''}</ul>
          <div class="checkout-summary__row"><span>${t('cartSubtotal')}</span><span>${moneyMAD(sub)}</span></div>
          <div class="checkout-summary__row"><span>${t('cartShipping')}</span><span>${moneyMAD(shipping)}</span></div>
          <div class="checkout-summary__row checkout-summary__row--total"><span>${t('cartTotal')}</span><span>${moneyMAD(total)}</span></div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px">
          <button type="button" class="btn btn--primary" id="checkoutSubmitBtn">${t('checkoutSubmit')}</button>
          <button type="button" class="btn btn--ghost" id="checkoutBackBtn">${t('checkoutCancel')}</button>
        </div>
      </form>
    `;
    $('checkoutSubmitBtn')?.addEventListener('click', (e) => onSubmit(e, values));
    $('checkoutBackBtn')?.addEventListener('click', () => {
      isOpen = false;
      closeModal();
      openDrawer();
    });
  }

  function restore(values) {
    isOpen = true;
    openModal('<div id="checkoutMount"></div>', t('checkoutTitle'));
    const mount = $('dialogBody');
    if (mount) render(mount, values);
  }

  function setSubmitting(on) {
    const btn = $('checkoutSubmitBtn');
    if (!btn) return;
    btn.disabled = on;
    btn.textContent = on ? '...' : t('checkoutSubmit');
  }

  function confirmPriceChange(nextTotals, values) {
    return new Promise((resolve) => {
      const amount = moneyMAD(nextTotals.totalMAD);
      const body = t('priceChangeBody').replace('{total}', amount);
      openModal(`
        <p class="dialog__text">${body}</p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px">
          <button type="button" class="btn btn--primary" id="priceConfirmBtn">${t('priceChangeConfirm')}</button>
          <button type="button" class="btn btn--ghost" id="priceCancelBtn">${t('priceChangeCancel')}</button>
        </div>
      `, t('priceChangeTitle'));
      $('priceConfirmBtn')?.addEventListener('click', () => { closeModal(); resolve(true); }, { once: true });
      $('priceCancelBtn')?.addEventListener('click', () => { restore(values); resolve(false); }, { once: true });
    });
  }

  function showSuccess(ref, data, items) {
    const list = items.map((i) => `<li>${productName(i.product)} × ${i.qty}</li>`).join('');
    const totalLine = data?.totalMAD != null ? `${moneyMAD(data.totalMAD)}` : '';
    openModal(`
      <p class="dialog__text">${t('orderSuccessTitle')}</p>
      <p class="checkout-success__ref">${ref}</p>
      ${getDemoMode() ? `<p class="dialog__text"><strong>${t('orderDemoNote')}</strong></p>` : ''}
      <ul class="checkout-success__list">${list}</ul>
      ${totalLine ? `<p class="dialog__text">${t('cartTotal')}: <strong>${totalLine}</strong></p>` : ''}
      <button type="button" class="btn btn--primary" id="orderSuccessCloseBtn">${t('orderBackShop')}</button>
    `, t('orderSuccessTitle'));
    $('orderSuccessCloseBtn')?.addEventListener('click', () => { isOpen = false; closeModal(); });
  }

  async function onSubmit(e, values) {
    e.preventDefault();
    const form = $('checkoutForm');
    if (!form) return;
    form.querySelectorAll('.checkout-error').forEach((el) => { el.textContent = ''; });
    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const city = form.elements.city.value.trim();
    const address = form.elements.address.value.trim();
    const notes = form.elements.notes.value.trim();
    const current = { name, phone, city, address, notes };
    let ok = true;
    if (name.length < 2) { form.querySelector('[data-err="name"]').textContent = t('errRequired'); ok = false; }
    if (!validatePhone(phone)) { form.querySelector('[data-err="phone"]').textContent = t('errPhone'); ok = false; }
    if (city.length < 2) { form.querySelector('[data-err="city"]').textContent = t('errRequired'); ok = false; }
    if (address.length < 5) { form.querySelector('[data-err="address"]').textContent = t('errRequired'); ok = false; }
    if (!getCartItems().length) { showToast(t('errCartEmpty')); ok = false; }
    if (!ok) return;
    setSubmitting(true);
    const items = getCartItems();
    const payload = {
      requestId: (crypto.randomUUID && crypto.randomUUID()) || `req-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      language: getLang(),
      currency: getCurrency(),
      customer: current,
      items: items.map((i) => ({ productId: i.product.id, quantity: i.qty })),
      paymentMethod: 'cash_on_delivery',
      expectedTotalMAD: totals().total,
      demoMode: getDemoMode(),
    };
    let data;
    try {
      data = await submitOrder(payload);
      if (data && !data.success && data.code === 'PRICE_MISMATCH' && data.totalsMAD?.totalMAD != null) {
        const accepted = await confirmPriceChange(data.totalsMAD, current);
        if (!accepted) return;
        payload.expectedTotalMAD = data.totalsMAD.totalMAD;
        payload.acceptPriceChange = true;
        data = await submitOrder(payload);
      }
    } catch {
      data = null;
    }
    if (data && data.success) {
      const ref = data.orderId || data.reference || `ZEY-${Date.now().toString(36).toUpperCase().slice(-8)}`;
      showSuccess(ref, data, items);
      clearCart();
      renderCart();
      isOpen = false;
      return;
    }
    showToast(data?.message || t('orderNetworkError'));
    restore(current);
  }

  function open() {
    if (!getCartItems().length) { showToast(t('errCartEmpty')); return; }
    closeDrawer();
    isOpen = true;
    openModal('<div id="checkoutMount"></div>', t('checkoutTitle'));
    const mount = $('dialogBody');
    if (mount) render(mount);
  }

  function refresh() {
    if (!isOpen) return;
    const body = $('dialogBody');
    if (body) render(body);
  }

  function close() {
    isOpen = false;
    closeModal();
  }

  return { open, refresh, close, isOpen: () => isOpen, setOpen: (value) => { isOpen = !!value; } };
}
