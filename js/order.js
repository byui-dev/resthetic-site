// Resthetic Home Decor — order form logic
//
// Product prices and delivery zone pricing live in data/catalog.json,
// shared with the server (see server.js) so the two can never drift apart.
// The displayed total here is for the customer's convenience only — the
// server recalculates it independently before creating a PayFast payment,
// so nothing from this file is ever trusted as the source of truth for price.
//
// Delivery pricing is zone-based, estimated from published 2026 South African
// courier rate cards (The Courier Guy Economy/Overnight, Fastway, PUDO) for
// small, light parcels shipped from Munsieville, Krugersdorp. These are
// ESTIMATES — confirm against your actual courier account before relying on
// them for real orders.

let PRODUCTS = {};
let DELIVERY_ZONES = {};

document.addEventListener('DOMContentLoaded', async () => {
  const productSelect = document.querySelector('#product-select');
  const qtyInput = document.querySelector('#qty');
  const qtyMinus = document.querySelector('#qty-minus');
  const qtyPlus = document.querySelector('#qty-plus');
  const zoneSelect = document.querySelector('#delivery-zone');
  const zoneNote = document.querySelector('#zone-note');

  const thumbImg = document.querySelector('#order-thumb-img');
  const productCatEl = document.querySelector('#order-product-cat');
  const productNameEl = document.querySelector('#order-product-name');
  const productUnitEl = document.querySelector('#order-product-unit');

  const subtotalEl = document.querySelector('#summary-subtotal');
  const deliveryEl = document.querySelector('#summary-delivery');
  const totalEl = document.querySelector('#summary-total');

  const orderForm = document.querySelector('#order-form');
  const submitBtn = orderForm?.querySelector('button[type="submit"]');
  const errorEl = document.querySelector('#order-error');

  if (!productSelect || !qtyInput || !zoneSelect) return; // not on the order page

  try {
    const res = await fetch('data/catalog.json');
    const catalog = await res.json();
    PRODUCTS = catalog.products;
    DELIVERY_ZONES = catalog.deliveryZones;
  } catch (err) {
    console.error('Could not load product catalog:', err);
    return;
  }

  function formatZAR(amount) {
    return `R${amount.toFixed(2)}`;
  }

  function currentProduct() {
    return PRODUCTS[productSelect.value] || PRODUCTS[Object.keys(PRODUCTS)[0]];
  }

  function updateProductDisplay() {
    const product = currentProduct();
    if (thumbImg) {
      thumbImg.src = product.image;
      thumbImg.alt = product.alt;
    }
    if (productCatEl) productCatEl.textContent = product.category;
    if (productNameEl) productNameEl.textContent = product.name;
    if (productUnitEl) productUnitEl.textContent = `${formatZAR(product.price)} ${product.unitLabel}, excl. delivery`;
  }

  function recalculate() {
    const qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);
    qtyInput.value = qty;

    const product = currentProduct();
    const zoneKey = zoneSelect.value;
    const zone = DELIVERY_ZONES[zoneKey];

    const subtotal = qty * product.price;
    const delivery = zone ? zone.price : 0;
    const total = subtotal + delivery;

    subtotalEl.textContent = formatZAR(subtotal);
    deliveryEl.textContent = delivery === 0 ? 'Free' : formatZAR(delivery);
    totalEl.textContent = formatZAR(total);

    if (zoneNote) {
      zoneNote.textContent = zone && zone.note ? zone.note : '';
      zoneNote.style.display = zone && zone.note ? 'block' : 'none';
    }
  }

  function refresh() {
    updateProductDisplay();
    recalculate();
  }

  // Preselect a product via ?product=wine-opener-set in the URL
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('product');
  if (requested && PRODUCTS[requested]) {
    productSelect.value = requested;
  }
  if (params.get('cancelled')) {
    showError('Your payment was cancelled before it completed — no charge was made. Feel free to try again.');
  }

  productSelect.addEventListener('change', refresh);
  qtyMinus?.addEventListener('click', () => {
    qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
    recalculate();
  });
  qtyPlus?.addEventListener('click', () => {
    qtyInput.value = (parseInt(qtyInput.value, 10) || 1) + 1;
    recalculate();
  });
  qtyInput.addEventListener('input', recalculate);
  zoneSelect.addEventListener('change', recalculate);

  refresh();

  function showError(message) {
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.style.display = 'block';
  }

  function hideError() {
    if (!errorEl) return;
    errorEl.style.display = 'none';
  }

  // Builds a hidden form from the fields PayFast requires and submits it,
  // which redirects the browser to PayFast's hosted payment page.
  function redirectToPayfast(actionUrl, fields) {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = actionUrl;
    form.style.display = 'none';

    Object.entries(fields).forEach(([key, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value;
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
  }

  if (orderForm) {
    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();

      const name = document.querySelector('#order-name')?.value.trim();
      const email = document.querySelector('#order-email')?.value.trim();
      const phone = document.querySelector('#order-phone')?.value.trim();
      const address = document.querySelector('#order-address')?.value.trim();

      if (!name || !email || !phone || !address) {
        showError('Please fill in all your details before continuing to payment.');
        return;
      }

      const payload = {
        productId: productSelect.value,
        qty: parseInt(qtyInput.value, 10) || 1,
        zoneKey: zoneSelect.value,
        customer: { name, email, phone, address },
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Redirecting to PayFast…';
      }

      try {
        const res = await fetch('/api/create-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Could not start payment.');
        }

        const { actionUrl, fields } = await res.json();
        redirectToPayfast(actionUrl, fields);
      } catch (err) {
        console.error(err);
        showError('Something went wrong starting your payment. Please try again, or contact us directly.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Proceed to payment';
        }
      }
    });
  }
});
