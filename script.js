const SUPABASE_CONFIG = {
  url: PRODUCT_CONFIG.supabaseUrl,
  key: PRODUCT_CONFIG.supabaseAnonKey,
  table: PRODUCT_CONFIG.supabaseTable,
  metaPixelId: PRODUCT_CONFIG.metaPixelId
};

const trackingFired = new Set();

function initProductData() {
  document.title = PRODUCT_CONFIG.metaTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = PRODUCT_CONFIG.metaDescription;

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.content = PRODUCT_CONFIG.metaTitle;
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.content = PRODUCT_CONFIG.metaDescription;

  const schemaProduct = document.getElementById('schemaProduct');
  if (schemaProduct) {
    schemaProduct.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      "name": PRODUCT_CONFIG.name,
      "description": PRODUCT_CONFIG.metaDescription,
      "image": [PRODUCT_CONFIG.images.hero, PRODUCT_CONFIG.images.banner].map(src => new URL(src, PRODUCT_CONFIG.pageUrl).href),
      "brand": { "@type": "Brand", "name": "VG Shop Py" },
      "offers": {
        "@type": "Offer",
        "url": PRODUCT_CONFIG.pageUrl,
        "price": PRODUCT_CONFIG.price,
        "priceCurrency": PRODUCT_CONFIG.currency,
        "availability": "https://schema.org/InStock",
        "shippingDetails": {
          "@type": "OfferShippingDetail",
          "shippingDestination": { "@type": "DefinedRegion", "name": "Paraguay" }
        }
      }
    });
  }

  const setText = (id, text) => { const el = document.getElementById(id); if (el) el.innerHTML = text; };
  setText('heroTitle', PRODUCT_CONFIG.heroTitle);
  setText('heroSubtitle', PRODUCT_CONFIG.heroSubtitle);
  setText('heroPrice', formatGuarani(PRODUCT_CONFIG.price));
  setText('heroOldPrice', formatGuarani(PRODUCT_CONFIG.oldPrice));
  setText('heroDiscount', `${Math.round(100 - (PRODUCT_CONFIG.price / PRODUCT_CONFIG.oldPrice) * 100)}% Descuento`);
  setText('ctaPrice', formatGuarani(PRODUCT_CONFIG.price));
  setText('checkoutProductName', PRODUCT_CONFIG.name);
  setText('productPriceTop', formatGuarani(PRODUCT_CONFIG.price));
  setText('summaryProductName', PRODUCT_CONFIG.shortName || PRODUCT_CONFIG.name);
  setText('summaryPriceUnit', formatGuarani(PRODUCT_CONFIG.price));
  setText('footerProductName', PRODUCT_CONFIG.name);
  setText('footerProductPrice', formatGuarani(PRODUCT_CONFIG.price));
  setText('footerSummaryProductName', PRODUCT_CONFIG.shortName || PRODUCT_CONFIG.name);
  setText('footerSummaryUnitPrice', formatGuarani(PRODUCT_CONFIG.price));
  setText('confirmationProductName', PRODUCT_CONFIG.name);
  setText('floatPrice', formatGuarani(PRODUCT_CONFIG.price));
  setText('buyPrice', formatGuarani(PRODUCT_CONFIG.price));
  setText('ctaProductName', PRODUCT_CONFIG.name);
  setText('ctaProductPrice', formatGuarani(PRODUCT_CONFIG.price));
  
  const setImg = (sel, src) => { const el = document.querySelector(sel); if (el) el.src = src; };
  setImg('#mainProductImage', PRODUCT_CONFIG.images.hero);
  setImg('#checkoutProductImage', PRODUCT_CONFIG.images.hero);
  setImg('#footerProductImage', PRODUCT_CONFIG.images.hero);
  setImg('#ctaProductImage', PRODUCT_CONFIG.images.hero);
  
  const thumbImages = [PRODUCT_CONFIG.images.img1, PRODUCT_CONFIG.images.img2, PRODUCT_CONFIG.images.img3, PRODUCT_CONFIG.images.img4];
  const thumbsList = document.querySelectorAll('.thumb');
  thumbsList.forEach((thumb, index) => {
    if (thumbImages[index]) {
      thumb.dataset.image = thumbImages[index];
      const img = thumb.querySelector('img');
      if (img) img.src = thumbImages[index];
    }
  });

  const combosHTML = `
    <option value="1" data-price="${PRODUCT_CONFIG.price}">1 unidad - ${formatGuarani(PRODUCT_CONFIG.price)}</option>
    <option value="2" data-price="${PRODUCT_CONFIG.combo2}">2 unidades - ${formatGuarani(PRODUCT_CONFIG.combo2)}</option>
    <option value="3" data-price="${PRODUCT_CONFIG.combo3}">3 unidades - ${formatGuarani(PRODUCT_CONFIG.combo3)}</option>
  `;
  const qs1 = document.getElementById('quantitySelect');
  if (qs1) qs1.innerHTML = combosHTML;
  const qs2 = document.getElementById('footerQuantitySelect');
  if (qs2) qs2.innerHTML = combosHTML;
  const ctaQty = document.getElementById('ctaQuantitySelect');
  if (ctaQty) ctaQty.innerHTML = combosHTML;
  updateOrderSummary();
  updateFooterSummary();
  updateCTASummary();
}

document.addEventListener('DOMContentLoaded', initProductData);

/* ========== TRACKING ========== */
function trackingPayload(quantity = Number(document.querySelector('#quantitySelect')?.value || 1)) {
  const subtotal = getPrice(quantity);
  return {
    producto: PRODUCT_CONFIG.name,
    precio: PRODUCT_CONFIG.price,
    cantidad: quantity,
    subtotal,
    moneda: PRODUCT_CONFIG.currency,
    currency: PRODUCT_CONFIG.currency,
    value: subtotal,
    items: [{ item_name: PRODUCT_CONFIG.name, item_id: PRODUCT_CONFIG.id, price: subtotal / quantity, item_category: PRODUCT_CONFIG.category, quantity }],
    origen: PRODUCT_CONFIG.origin,
    url: window.location.href,
  };
}

function metaPayload(payload) {
  const quantity = Number(payload.cantidad || payload.quantity || 1);
  const value = Number(payload.subtotal || payload.value || PRODUCT_CONFIG.price * quantity);

  return {
    content_name: PRODUCT_CONFIG.name,
    content_type: 'product',
    content_ids: [PRODUCT_CONFIG.id],
    contents: [{ id: PRODUCT_CONFIG.id, quantity, item_price: value / quantity }],
    value,
    currency: PRODUCT_CONFIG.currency,
    quantity,
    num_items: quantity,
    order_id: payload.transaction_id,
  };
}

// Measurement failures must never interrupt checkout or confirmation.
function runTracking(callback) {
  try { callback(); } catch (error) { console.warn('Medición no disponible.', error); }
}

function fireTracking(key, callback) {
  if (trackingFired.has(key)) return;
  try { callback(); trackingFired.add(key); } catch (error) { console.warn('Evento no disponible.', error); }
}

function trackGA(eventName, payload = trackingPayload()) {
  if (typeof window.gtag !== 'function') return;
  // gtag already pushes to dataLayer. A second event push can fire GTM tags twice.
  window.gtag('event', eventName, { ...payload, send_to: 'G-8WM6CYEB73' });
}

function trackMeta(eventName, payload = trackingPayload()) {
  if (typeof window.fbq !== 'function') return;
  const options = payload.transaction_id ? { eventID: `${eventName}:${payload.transaction_id}` } : undefined;
  window.fbq('trackSingle', SUPABASE_CONFIG.metaPixelId, eventName, metaPayload(payload), options);
}

function trackLandingEvent(eventName, payload = trackingPayload()) {
  const names = {
    page_view: ['page_view', 'PageView'],
    view_item: ['view_item', 'ViewContent'],
    begin_checkout: ['begin_checkout', 'InitiateCheckout'],
    lead: ['generate_lead', 'Lead'],
    purchase: ['purchase', 'Purchase'],
  };
  const pair = names[eventName];
  if (!pair) return;
  if (['lead', 'purchase'].includes(eventName) && !payload.transaction_id) return;
  const scope = payload.transaction_id || payload.checkout_id || 'page';
  fireTracking(`ga4:${pair[0]}:${scope}`, () => trackGA(pair[0], payload));
  fireTracking(`meta:${pair[1]}:${scope}`, () => trackMeta(pair[1], payload));
}

function trackCheckoutStart(form) {
  if (!form || form.dataset.checkoutId) return;
  form.dataset.checkoutId = generateOrderNumber();
  const payload = { ...trackingPayload(Number(form.elements.quantity.value || 1)), checkout_id: form.dataset.checkoutId };
  trackLandingEvent('begin_checkout', payload);
  runTracking(() => window.VisitorTracker?.trackEcommerce('begin_checkout', {
    productName: PRODUCT_CONFIG.name, productPrice: PRODUCT_CONFIG.price, revenue: payload.value,
  }));
}

/* ========== GALLERY ========== */
const thumbs = document.querySelectorAll('.thumb');
const mainImage = document.querySelector('#mainProductImage');

thumbs.forEach((thumb) => {
  thumb.addEventListener('click', () => {
    thumbs.forEach((item) => item.classList.remove('active'));
    thumb.classList.add('active');
    if (mainImage) mainImage.src = thumb.dataset.image;
  });
});

document.querySelector('.gallery-arrow-right')?.addEventListener('click', () => {
  const active = document.querySelector('.thumb.active');
  const items = Array.from(thumbs);
  const idx = items.indexOf(active);
  const next = items[(idx + 1) % items.length];
  if (next) next.click();
});

document.querySelector('.gallery-arrow-left')?.addEventListener('click', () => {
  const active = document.querySelector('.thumb.active');
  const items = Array.from(thumbs);
  const idx = items.indexOf(active);
  const prev = items[(idx - 1 + items.length) % items.length];
  if (prev) prev.click();
});

/* ========== VIEWER COUNT + STOCK ========== */
const viewerCount = document.querySelector('#viewerCount');
const stockCount = document.querySelector('#stockCount');

// Stock simulado persistente: arranca en 24, baja como máximo 1 unidad
// cada ~5 horas, nunca por debajo de 3. Si hubiera stock real de Supabase,
// se debe priorizar ese dato antes de este bloque.
const STOCK_KEY = 'mochilaStock_v2';
const STOCK_START = 24;
const STOCK_MIN = 3;
const STOCK_STEP_MS = 5 * 60 * 60 * 1000; // 5 horas por unidad

function computeStock() {
  const now = Date.now();
  let data = null;
  try { data = JSON.parse(localStorage.getItem(STOCK_KEY)); } catch { data = null; }
  if (!data || typeof data.value !== 'number' || typeof data.ts !== 'number') {
    data = { value: STOCK_START, ts: now };
    try { localStorage.setItem(STOCK_KEY, JSON.stringify(data)); } catch {}
    return data.value;
  }
  if (data.value > STOCK_MIN) {
    const steps = Math.floor((now - data.ts) / STOCK_STEP_MS);
    if (steps > 0) {
      data.value = Math.max(STOCK_MIN, data.value - steps);
      data.ts = data.ts + steps * STOCK_STEP_MS;
      try { localStorage.setItem(STOCK_KEY, JSON.stringify(data)); } catch {}
    }
  }
  return data.value;
}

if (stockCount) stockCount.textContent = String(computeStock());

// Contador de personas: deriva suave (±1), sin cambios bruscos.
function driftViewerCount() {
  if (!viewerCount) return;
  let n = parseInt(viewerCount.textContent, 10);
  if (!Number.isFinite(n)) n = 14;
  n += Math.random() < 0.5 ? -1 : 1;
  if (n < 9) n = 9;
  if (n > 21) n = 21;
  viewerCount.textContent = String(n);
}
setInterval(driftViewerCount, 9000);

/* ========== FORMATTING ========== */
function formatGuarani(value) {
  return `Gs. ${Number(value).toLocaleString('es-PY')}`;
}

function getQuantityText(quantity) {
  return `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
}

function cleanText(value, fallback = '') {
  const text = String(value || '').trim().replace(/\s+/g, ' ');
  return text || fallback;
}

function cleanReferenceNote(value, city) {
  const note = cleanText(value);
  if (!note) return '';

  const compactNote = note.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
  const compactCity = cleanText(city).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');

  if (compactCity && compactNote === compactCity) return '';
  return note;
}

function getDeliveryZone(city) {
  return isCashOnDeliveryArea(city) ? 'Asunción/Central' : 'Interior';
}

/* ========== ORDER SUMMARY ========== */
const quantitySelect = document.querySelector('#quantitySelect');
const productPriceTop = document.querySelector('#productPriceTop');
const summaryQuantityText = document.querySelector('#summaryQuantityText');
const summarySubtotal = document.querySelector('#summarySubtotal');
const summaryPriceUnit = document.querySelector('#summaryPriceUnit');
const summaryQuantity = document.querySelector('#summaryQuantity');
const summaryTotal = document.querySelector('#summaryTotal');
const getPrice = (qty) => qty === 3 ? PRODUCT_CONFIG.combo3 : qty === 2 ? PRODUCT_CONFIG.combo2 : PRODUCT_CONFIG.price;

function updateOrderSummary() {
  if (!quantitySelect) return;
  const quantity = Number(quantitySelect.value || 1);
  const price = getPrice(quantity);
  const qText = getQuantityText(quantity);
  const totalText = formatGuarani(price);
  if (productPriceTop) productPriceTop.textContent = totalText;
  if (summaryQuantityText) summaryQuantityText.textContent = qText;
  if (summarySubtotal) summarySubtotal.textContent = totalText;
  if (summaryPriceUnit) summaryPriceUnit.textContent = formatGuarani(PRODUCT_CONFIG.price);
  if (summaryQuantity) summaryQuantity.textContent = qText;
  if (summaryTotal) summaryTotal.textContent = totalText;
}

function updateFooterSummary() {
  const footerQty = document.querySelector('#footerQuantitySelect');
  const footerSummaryQty = document.querySelector('#footerSummaryQuantity');
  const footerSummaryUnitPrice = document.querySelector('#footerSummaryUnitPrice');
  const footerSummaryQtyText = document.querySelector('#footerSummaryQty');
  const footerSummaryTotal = document.querySelector('#footerSummaryTotal');
  if (!footerQty) return;
  const quantity = Number(footerQty.value || 1);
  const price = getPrice(quantity);
  const qText = getQuantityText(quantity);
  const totalText = formatGuarani(price);
  if (footerSummaryQty) footerSummaryQty.textContent = qText;
  if (footerSummaryUnitPrice) footerSummaryUnitPrice.textContent = formatGuarani(PRODUCT_CONFIG.price);
  if (footerSummaryQtyText) footerSummaryQtyText.textContent = qText;
  if (footerSummaryTotal) footerSummaryTotal.textContent = totalText;
}

function updateCTASummary() {
  const ctaQty = document.querySelector('#ctaQuantitySelect');
  const ctaSubtotal = document.querySelector('#ctaSummarySubtotal');
  const ctaShipping = document.querySelector('#ctaSummaryShipping');
  const ctaTotal = document.querySelector('#ctaSummaryTotal');
  const ctaProductPrice = document.querySelector('#ctaProductPrice');
  if (!ctaQty) return;
  const quantity = Number(ctaQty.value || 1);
  const price = getPrice(quantity);
  const totalText = formatGuarani(price);
  if (ctaProductPrice) ctaProductPrice.textContent = totalText;
  if (ctaSubtotal) ctaSubtotal.textContent = totalText;

  if (ctaTotal) ctaTotal.textContent = totalText;
}

/* ========== DELIVERY NOTICE ========== */
function normalizeZone(value) {
  return cleanText(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function isCashOnDeliveryArea(value, department = '') {
  const region = normalizeZone(department);
  if (region) return ['central', 'asuncion', 'capital', 'distrito capital'].includes(region);
  const areas = ['asuncion', 'central', 'san lorenzo', 'fernando de la mora', 'luque', 'capiata', 'lambare', 'mariano roque alonso', 'nemby', 'villa elisa', 'san antonio', 'limpio', 'itaugua', 'ita', 'aregua', 'ypane'];
  return areas.includes(normalizeZone(value));
}

function setDeliveryNoticeText(notice, value, department = '') {
  if (!notice) return;
  const hasZone = Boolean(value || department);
  const isCOD = hasZone && isCashOnDeliveryArea(value, department);
  notice.classList.toggle('delivery-ok', Boolean(isCOD));
  notice.classList.toggle('delivery-interior', hasZone && !isCOD);
  notice.textContent = !hasZone
    ? 'Envío GRATIS a todo Paraguay. Asunción y Central: pago contra entrega. Interior: se coordina una seña previa.'
    : isCOD
      ? 'Envío GRATIS y pago contra entrega. No abonás nada ahora.'
      : 'Envío GRATIS. Para el interior se coordina una seña previa antes del despacho.';
}

function setPaymentNoteText(note, value, department = '') {
  if (!note) return;
  note.textContent = !(value || department)
    ? 'No pagás nada ahora. Primero registramos tu pedido y luego confirmamos datos antes de enviar.'
    : isCashOnDeliveryArea(value, department)
      ? 'No pagás nada ahora, abonás al recibir cuando se concrete la entrega.'
      : 'Interior: se coordina una seña previa y el saldo al recibir.';
}

function initFormDeliveryNotices() {
  document.querySelectorAll('[data-order-form]').forEach((form) => {
    const city = form.querySelector('[name="city"]');
    const department = form.querySelector('[name="department"]');
    const notice = form.querySelector('.delivery-notice');
    const note = form.querySelector('.order-summary p');
    const update = () => {
      setDeliveryNoticeText(notice, city?.value.trim() || '', department?.value.trim() || '');
      setPaymentNoteText(note, city?.value.trim() || '', department?.value.trim() || '');
      updateShippingSummary(form);
    };
    city?.addEventListener('input', update);
    department?.addEventListener('input', update);
    update();
  });
}

function updateShippingSummary(form) {
  const shipping = form.querySelector('[id$="SummaryShipping"], #summaryShipping');
  if (shipping) shipping.textContent = 'GRATIS';
  const totalLabel = form.querySelector('.order-summary dl > div:last-child dt');
  if (totalLabel) totalLabel.textContent = 'Total';
}

function initDeliverySelects() {
  document.querySelectorAll('[data-order-form]').forEach(form => {
    const department = form.elements.department;
    const city = form.elements.city;
    const other = form.elements.otherCity;
    const otherLabel = other.closest('label');
    for (const name of Object.keys(CITIES_BY_DEPARTMENT)) department.add(new Option(name, name));
    const resetOther = () => {
      other.value = '';
      other.required = false;
      other.disabled = true;
      otherLabel.hidden = true;
    };
    const updateCities = () => {
      resetOther();
      const cities = CITIES_BY_DEPARTMENT[department.value] || [];
      city.replaceChildren(new Option(cities.length ? 'Elegí tu ciudad' : 'Primero elegí departamento', '', true, true));
      city.options[0].disabled = true;
      city.disabled = !cities.length;
      for (const name of [...cities].sort((a, b) => a.localeCompare(b, 'es'))) city.add(new Option(name, name));
      if (cities.length) city.add(new Option('Otra ciudad', '__other__'));
      city.dispatchEvent(new Event('input', { bubbles: true }));
    };
    department.addEventListener('change', updateCities);
    city.addEventListener('change', () => {
      const custom = city.value === '__other__';
      resetOther();
      otherLabel.hidden = !custom;
      other.disabled = !custom;
      other.required = custom;
      if (custom) other.focus();
    });
    form.addEventListener('reset', () => queueMicrotask(updateCities));
    updateCities();
  });
}

/* ========== INLINE DELIVERY MAPS ========== */
const deliveryMaps = new WeakMap();
const defaultLocation = [-25.2637, -57.5759];

function createGoogleMapsLink(lat, lng) {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function safeMapLink(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function setupDeliveryMap(form) {
  const panel = form.querySelector('[data-location]');
  if (!panel) return;
  const state = { panel, map: null, marker: null, revision: 0, searchController: null };
  deliveryMaps.set(form, state);
  const status = panel.querySelector('[data-location-status]');
  const input = form.elements.map;
  const gps = panel.querySelector('[data-location-gps]');
  const clear = panel.querySelector('[data-location-clear]');
  const search = panel.querySelector('[data-location-search]');
  const find = panel.querySelector('[data-location-find]');
  const canvas = panel.querySelector('[data-location-map]');

  const saveLink = (value) => {
    input.value = value;
    clear.hidden = !value;
  };
  const setPoint = (lat, lng) => {
    state.revision++;
    saveLink(createGoogleMapsLink(lat, lng));
    if (state.map) {
      if (!state.marker) {
        state.marker = L.marker([lat, lng], { draggable: true, title: 'Tu ubicación de entrega: arrastrá para ajustar', alt: 'Ubicación de entrega' }).addTo(state.map);
        state.marker.on('dragend', () => { const p = state.marker.getLatLng(); setPoint(p.lat, p.lng); });
      } else state.marker.setLatLng([lat, lng]);
      state.map.setView([lat, lng], 17);
    }
    status.textContent = 'Ubicación seleccionada. Arrastrá el pin si necesitás ajustarla.';
  };
  const removeMarker = () => {
    if (state.marker && state.map) state.map.removeLayer(state.marker);
    state.marker = null;
  };
  const reset = () => {
    state.revision++;
    state.searchController?.abort();
    removeMarker();
    saveLink('');
    search.value = '';
    gps.disabled = false;
    find.disabled = false;
    status.textContent = 'Tocá el mapa para marcar tu casa. También podés arrastrar el pin.';
    state.map?.setView(defaultLocation, 12);
  };
  state.reset = reset;
  state.ensureMap = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (!state.map && typeof L !== 'undefined') {
      state.map = L.map(canvas, { scrollWheelZoom: false }).setView(defaultLocation, 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(state.map).on('tileerror', () => {
        status.textContent = 'No pudimos cargar parte del mapa. Podés usar GPS o intentar de nuevo.';
      });
      state.map.on('click', (e) => setPoint(e.latlng.lat, e.latlng.lng));
    } else if (!state.map) {
      status.textContent = 'El mapa no cargó. Usá GPS o intentá recargar la página.';
    }
    state.map?.invalidateSize({ pan: false });
  };
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => state.ensureMap()).observe(canvas);
  }
  state.ensureMap();
  clear.addEventListener('click', reset);
  gps.addEventListener('click', () => {
    if (!navigator.geolocation) { status.textContent = 'GPS no disponible. Marcá tu casa en el mapa.'; return; }
    const revision = ++state.revision;
    gps.disabled = true;
    status.textContent = 'Buscando tu ubicación… Permití el acceso cuando el navegador lo solicite.';
    navigator.geolocation.getCurrentPosition((position) => {
      gps.disabled = false;
      if (revision !== state.revision) return;
      setPoint(position.coords.latitude, position.coords.longitude);
    }, () => {
      gps.disabled = false;
      if (revision !== state.revision) return;
      status.textContent = 'No pudimos obtener tu GPS. Podés buscar tu dirección o marcar el mapa.';
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });
  const searchPlace = async () => {
    const query = search.value.trim();
    if (!query) { status.textContent = 'Escribí una dirección o un lugar para buscar.'; search.focus(); return; }
    state.searchController?.abort();
    state.searchController = new AbortController();
    const revision = ++state.revision;
    find.disabled = true;
    status.textContent = 'Buscando dirección…';
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=py&q=${encodeURIComponent(query)}`, { signal: state.searchController.signal });
      if (!response.ok) throw new Error('Búsqueda no disponible');
      const places = await response.json();
      if (revision !== state.revision) return;
      if (!places.length) { status.textContent = 'No encontramos ese lugar. Probá otra dirección o tocá el mapa.'; return; }
      setPoint(Number(places[0].lat), Number(places[0].lon));
    } catch (error) {
      if (revision === state.revision && error.name !== 'AbortError') status.textContent = 'No pudimos buscar. Podés usar GPS o tocar el mapa.';
    } finally { find.disabled = false; }
  };
  find.addEventListener('click', searchPlace);
  search.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); searchPlace(); } });
}

function initMapPicker() {
  document.querySelectorAll('[data-order-form]').forEach(setupDeliveryMap);
}

/* ========== CHECKOUT NAV ========== */
const productPage = document.querySelector('[data-page="product"]');
const checkoutPage = document.querySelector('[data-page="checkout"]');
const buyButton = document.querySelector('#pedido');
const backLink = document.querySelector('.back-link');
const closeCheckout = document.querySelector('.checkout-close');
const confirmation = document.querySelector('#confirmation');
const orderNumberEl = document.querySelector('#orderNumber');
const confirmationPhone = document.querySelector('#confirmationPhone');
const confirmationPaymentText = document.querySelector('#confirmationPaymentText');
const formError = document.querySelector('#formError');

let lastCheckoutTrigger = null;
let lastOrderForm = null;

function showCheckout() {
  if (!productPage || !checkoutPage) return;
  lastCheckoutTrigger = document.activeElement;
  trackCheckoutStart(document.querySelector('#purchaseForm'));
  checkoutPage.hidden = false;
  requestAnimationFrame(() => deliveryMaps.get(document.querySelector('#purchaseForm'))?.ensureMap());
  document.body.classList.add('checkout-open');
  document.documentElement.style.overflow = 'hidden';
  setTimeout(() => checkoutPage.querySelector('input[name="name"]')?.focus(), 80);
}

function showProduct() {
  if (!productPage || !checkoutPage) return;
  checkoutPage.hidden = true;
  document.body.classList.remove('checkout-open');
  document.documentElement.style.overflow = '';
  lastCheckoutTrigger?.focus({ preventScroll: true });
}

document.querySelectorAll('a[href="#checkout"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    showCheckout();
  });
});
backLink?.addEventListener('click', (e) => { e.preventDefault(); showProduct(); });
closeCheckout?.addEventListener('click', showProduct);
checkoutPage?.addEventListener('click', (e) => { if (e.target === checkoutPage) showProduct(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!confirmation?.classList.contains('hidden')) closeConfirmation();
  else if (checkoutPage && !checkoutPage.hidden) showProduct();
});

/* ========== ORDER ========== */
function generateOrderNumber() {
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(3)), n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `#PY${Date.now().toString(36).toUpperCase()}${suffix}`;
}

function saveOrder(order) {
  try {
    const stored = JSON.parse(localStorage.getItem('mochilaOrders') || '[]');
    const orders = Array.isArray(stored) ? stored : [];
    orders.push(order);
    localStorage.setItem('mochilaOrders', JSON.stringify(orders));
  } catch { /* La copia local es opcional; el pedido ya está guardado en el servidor. */ }
}

async function saveOrderToSupabase(order) {
  const response = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.table}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_CONFIG.key,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(order),
  });
  if (!response.ok) {
    const msg = await response.text().catch(() => '');
    throw new Error(msg || 'Error guardando pedido en Supabase.');
  }
}

function buildOrderWhatsAppUrl(order) {
  const lines = [
    'Hola! 👋 Acabo de realizar un pedido en la web ✅',
    '',
    `🧾 Pedido: ${order.id}`,
    `🎒 Producto: ${PRODUCT_CONFIG.name}`,
    `📦 Cantidad: ${order.quantity || 1}`,
    `💰 Total: ${formatGuarani(order.subtotal || PRODUCT_CONFIG.price)}`,
    '🚚 Envío: GRATIS',
  ];
  if (order.name) lines.push(`👤 Nombre: ${order.name}`);
  if (order.phone) lines.push(`📱 WhatsApp: ${order.phone}`);
  const zone = [order.city, order.department].filter(Boolean).join(', ');
  if (zone) lines.push(`📍 Zona: ${zone}`);
  if (order.notes) lines.push(`🏠 Dirección y referencia: ${order.notes}`);
  if (safeMapLink(order.mapUrl)) lines.push(`🗺 Ubicación: ${order.mapUrl}`);
  lines.push('', 'Quiero confirmar mi pedido, ¿me ayudan? 🙌');
  const number = String(PRODUCT_CONFIG.whatsapp || '').replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`;
}

let confirmedOrder = null;

function showConfirmation(order) {
  confirmedOrder = order;
  const text = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  text('orderNumber', order.id);
  text('confirmationGreeting', `${order.name.split(' ')[0]}, recibimos tu pedido. Ahora coordinamos los detalles con vos.`);
  text('confirmationProductName', PRODUCT_CONFIG.name);
  text('confirmationQuantity', getQuantityText(order.quantity));
  text('confirmationTotal', formatGuarani(order.subtotal));
  text('confirmationShipping', 'GRATIS');
  text('confirmationZone', [order.city, order.department].filter(Boolean).join(', '));
  text('confirmationReference', order.notes);
  text('confirmationPhone', `+595 ${order.phone}`);
  text('confirmationPaymentText', order.paymentMode === 'cash_on_delivery'
    ? 'Pagás al recibir. No tenés que abonar nada ahora.'
    : 'Tu envío es GRATIS. Para el interior, coordinaremos una seña previa al despacho.');
  document.querySelector('#confirmationImage').src = PRODUCT_CONFIG.images.hero;
  const mapLink = document.querySelector('#confirmationMap');
  const url = safeMapLink(order.mapUrl);
  mapLink.hidden = !url;
  if (url) mapLink.href = url; else mapLink.removeAttribute('href');
  document.querySelector('#confirmationWhatsApp').href = buildOrderWhatsAppUrl(order);
  if (checkoutPage) checkoutPage.hidden = true;
  confirmation.classList.remove('hidden');
  document.body.classList.add('checkout-open');
  document.documentElement.style.overflow = 'hidden';
  confirmation.querySelector('.confirmation-card').scrollTop = 0;
  confirmation.querySelector('.confirmation-card').focus({ preventScroll: true });
}

function closeConfirmation() {
  confirmation?.classList.add('hidden');
  showProduct();
  if (lastOrderForm?.id === 'ctaForm') lastOrderForm.querySelector('[name="name"]')?.focus({ preventScroll: true });
}

document.querySelectorAll('[data-close-confirmation]').forEach(button => button.addEventListener('click', closeConfirmation));
confirmation?.addEventListener('click', (e) => { if (e.target === confirmation) closeConfirmation(); });

// Keep keyboard navigation inside the currently open dialog.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const dialog = !confirmation.classList.contains('hidden') ? confirmation : !checkoutPage.hidden ? checkoutPage : null;
  if (!dialog) return;
  const focusable = Array.from(dialog.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex="0"]')).filter(el => !el.disabled && el.getClientRects().length && !el.closest('[hidden]'));
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (!first) return;
  if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && (document.activeElement === last || !focusable.includes(document.activeElement))) { event.preventDefault(); first.focus(); }
});

/* ========== VALIDATION ========== */
function normalizePhone(value) {
  return String(value).replace(/[\s\-\(\)]/g, '').replace(/^(?:\+595|595|0)/, '');
}

function isParaguayanPhone(value) {
  return /^9\d{8}$/.test(normalizePhone(value));
}

/* ========== FORM SUBMISSION ========== */
const orderForms = document.querySelectorAll('[data-order-form]');
orderForms.forEach(form => form.addEventListener('focusin', () => trackCheckoutStart(form)));

orderForms.forEach((form) => form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const quantity = Number(formData.get('quantity') || 1);
  const submitButton = form.querySelector('button[type="submit"]');
  const btnText = submitButton?.querySelector('.btn-text');
  const btnLoader = submitButton?.querySelector('.btn-loader');
  const currentFormError = form.querySelector('.form-error') || formError;
  if (submitButton?.disabled) return;

  const name = cleanText(formData.get('name'));
  const phone = normalizePhone(cleanText(formData.get('phone')));
  const selectedCity = cleanText(formData.get('city'));
  const city = selectedCity === '__other__' ? cleanText(formData.get('otherCity')) : selectedCity;
  const department = cleanText(formData.get('department') || formData.get('departamento'));
  const address = cleanText(formData.get('address'), cleanText(formData.get('notes')));
  const neighborhood = cleanText(formData.get('neighborhood'));
  const notes = cleanReferenceNote(formData.get('notes'), city);
  const mapUrl = cleanText(formData.get('map'), 'No informado');

  if (currentFormError) currentFormError.textContent = '';

  if (!name || !phone || !department || !city || !Object.hasOwn(CITIES_BY_DEPARTMENT, department) || (selectedCity !== '__other__' && !CITIES_BY_DEPARTMENT[department].includes(city))) {
    if (currentFormError) currentFormError.textContent = 'Completá nombre, WhatsApp, departamento y ciudad para confirmar tu pedido.';
    return;
  }

  if (notes.length < 10 || notes.length > 500) {
    if (currentFormError) currentFormError.textContent = 'Agregá tu dirección y una referencia de entrega (entre 10 y 500 caracteres).';
    form.elements.notes.focus();
    return;
  }

  if (!isParaguayanPhone(phone)) {
    if (currentFormError) currentFormError.textContent = 'Ingresá un número de teléfono válido (ej: 0981 123 456).';
    return;
  }

  if (![1, 2, 3].includes(quantity)) {
    if (currentFormError) currentFormError.textContent = 'Elegí una cantidad válida.';
    return;
  }

  const subtotal = getPrice(quantity);
  const orderId = generateOrderNumber();
  const paymentMode = isCashOnDeliveryArea(city, department) ? 'cash_on_delivery' : 'deposit_required_for_interior';
  const referenceParts = [`Combo: ${getQuantityText(quantity)}`, 'Color: Negro'];
  if (neighborhood) referenceParts.push(`Barrio: ${neighborhood}`);
  if (notes) referenceParts.push(`Referencia: ${notes}`);
  referenceParts.push(paymentMode === 'cash_on_delivery' ? 'Pago contra entrega' : 'Interior: coordinar abono previo');

  const order = {
    id: orderId,
    producto: PRODUCT_CONFIG.name,
    precio: PRODUCT_CONFIG.price,
    cantidad: quantity,
    subtotal,
    ganancia: 0,
    nombre: name,
    telefono: phone,
    correo: cleanText(formData.get('email'), 'No informado'),
    ci: cleanText(formData.get('ci'), 'No informado'),
    departamento: department,
    ciudad: city,
    direccion: address,
    referencia: referenceParts.join(' | '),
    ubicacion_maps: mapUrl,
    estado: 'Pendiente',
    origen: PRODUCT_CONFIG.origin,
    created_at: new Date().toISOString(),
  };

  if (submitButton) {
    submitButton.disabled = true;
    if (btnText) btnText.classList.add('hidden');
    if (btnLoader) btnLoader.classList.remove('hidden');
  }

  try {
    await saveOrderToSupabase(order);
    saveOrder(order);
    try {
    const payload = { ...trackingPayload(quantity), transaction_id: orderId, value: subtotal };
    trackLandingEvent('lead', payload);
    trackLandingEvent('purchase', payload);
    window.VisitorTracker?.trackEcommerce('generate_lead', {
      productName: PRODUCT_CONFIG.name,
      productPrice: PRODUCT_CONFIG.price,
      orderId,
      revenue: subtotal,
    });
    window.VisitorTracker?.trackEcommerce('purchase', {
      productName: PRODUCT_CONFIG.name,
      productPrice: PRODUCT_CONFIG.price,
      orderId,
      revenue: subtotal,
    });
    } catch (trackingError) { console.warn('No se pudo registrar la analítica del pedido.', trackingError); }
  } catch (error) {
    console.error(error);
    if (currentFormError) currentFormError.textContent = 'No se pudo guardar el pedido. Revisá la conexión o intentá de nuevo.';
    if (submitButton) {
      submitButton.disabled = false;
      if (btnText) btnText.classList.remove('hidden');
      if (btnLoader) btnLoader.classList.add('hidden');
    }
    return;
  }

  lastOrderForm = form;
  form.reset();
  deliveryMaps.get(form)?.reset();
  updateShippingSummary(form);
  delete form.dataset.checkoutId;
  updateOrderSummary();
  updateFooterSummary();
  updateCTASummary();
  setDeliveryNoticeText(form.querySelector('.delivery-notice'), '');
  let noteEl;
  if (form.id === 'purchaseForm') noteEl = document.querySelector('#paymentNote');
  else if (form.id === 'ctaForm') noteEl = document.querySelector('#ctaPaymentNote');
  else noteEl = document.querySelector('#footerPaymentNote');
  setPaymentNoteText(noteEl, '');
  if (submitButton) {
    submitButton.disabled = false;
    if (btnText) btnText.classList.remove('hidden');
    if (btnLoader) btnLoader.classList.add('hidden');
  }
  showConfirmation({ id: orderId, phone, paymentMode, name, quantity, subtotal, city, department, notes, mapUrl });
}));

/* ========== EVENT BINDINGS ========== */
quantitySelect?.addEventListener('change', updateOrderSummary);
document.querySelector('#footerQuantitySelect')?.addEventListener('change', updateFooterSummary);
document.querySelector('#ctaQuantitySelect')?.addEventListener('change', updateCTASummary);
updateOrderSummary();
updateFooterSummary();
updateCTASummary();
initMapPicker();
initDeliverySelects();
initFormDeliveryNotices();

/* ========== WHATSAPP ========== */
function buildWhatsAppUrl() {
  const message =
    `Hola 👋 Quiero comprar la ${PRODUCT_CONFIG.name}.\n\n` +
    `🎒 Producto: ${PRODUCT_CONFIG.name}\n` +
    `💰 Precio: ${formatGuarani(PRODUCT_CONFIG.price)}\n` +
    `📦 Cantidad: 1\n` +
    `🌐 Página: ${window.location.href}\n\n` +
    `¿Sigue disponible?`;
  const number = String(PRODUCT_CONFIG.whatsapp || '').replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

let lastWhatsAppTrack = 0;
function trackWhatsAppClick() {
  const now = Date.now();
  if (now - lastWhatsAppTrack < 1500) return; // evita doble clic duplicado
  lastWhatsAppTrack = now;
  const isConfirmation = this?.id === 'confirmationWhatsApp';
  const payload = trackingPayload(isConfirmation && confirmedOrder ? confirmedOrder.quantity : 1);
  runTracking(() => trackMeta('Contact', payload));
  runTracking(() => trackGA('whatsapp_click', payload));
  runTracking(() => window.VisitorTracker?.trackEvent?.('whatsapp_click'));
}

function initWhatsApp() {
  const url = buildWhatsAppUrl();
  document.querySelectorAll('.wa-link').forEach((el) => {
    el.setAttribute('href', url);
    el.addEventListener('click', trackWhatsAppClick);
  });
  // Botón de "Enviar mi pedido por WhatsApp" en la confirmación (href se arma al confirmar)
  document.querySelector('#confirmationWhatsApp')?.addEventListener('click', trackWhatsAppClick);
}
initWhatsApp();

/* ========== MOBILE BAR ========== */
function initMobileBar() {
  const bar = document.getElementById('mobileBar');
  const ctaFinal = document.getElementById('cta-final');
  if (!bar || !ctaFinal || typeof IntersectionObserver === 'undefined') return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => bar.classList.toggle('bar-hidden', entry.isIntersecting));
  }, { threshold: 0.12 });
  io.observe(ctaFinal);
}
initMobileBar();

// Both SDK bootstraps queue events until their external scripts are ready.
trackLandingEvent('page_view', trackingPayload(1));
trackLandingEvent('view_item', trackingPayload(1));

/* ========== INTERSECTION OBSERVER ANIMATIONS ========== */
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.fade-up').forEach((el) => observer.observe(el));

// Visitor tracking
(function () {
  const SUPABASE_URL = SUPABASE_CONFIG.url;
  const SUPABASE_KEY = SUPABASE_CONFIG.key;
  const TRACK_URL = `${SUPABASE_URL}/functions/v1/track-visitor`;
  let sessionId = 'sess_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
  try {
    sessionId = sessionStorage.getItem('lp_session_id') || sessionId;
    sessionStorage.setItem('lp_session_id', sessionId);
  } catch { /* El seguimiento no debe bloquear la página. */ }
  let hbInterval = null;
  let hidden = false;

  function send(event, extra = {}) {
    if (!SUPABASE_URL || !SUPABASE_KEY) return;
    const params = new URLSearchParams(window.location.search);
    fetch(TRACK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
      body: JSON.stringify({
        event, sessionId, pageUrl: location.href, pageTitle: document.title,
        referrer: document.referrer, userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`, viewport: `${innerWidth}x${innerHeight}`,
        landingPage: PRODUCT_CONFIG.origin, timestamp: new Date().toISOString(),
        utmSource: params.get('utm_source'), utmMedium: params.get('utm_medium'),
        utmCampaign: params.get('utm_campaign'), utmContent: params.get('utm_content'),
        utmTerm: params.get('utm_term'), ...extra
      }),
      keepalive: event === 'page_hide'
    }).catch(() => {});
  }

  function startHb() { if (!hbInterval) hbInterval = setInterval(() => { if (!hidden && document.visibilityState === 'visible') send('heartbeat'); }, 30000); }
  function stopHb() { if (hbInterval) { clearInterval(hbInterval); hbInterval = null; } }
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (hidden) { send('page_hide'); stopHb(); } else { send('page_view'); startHb(); } });
  window.addEventListener('beforeunload', () => send('page_hide'));
  window.addEventListener('pagehide', () => send('page_hide'));

  send('page_view');
  startHb();

  window.VisitorTracker = { trackEvent: send, trackEcommerce: (evt, data) => send(evt, { productName: data?.productName || PRODUCT_CONFIG.name, productPrice: data?.productPrice || PRODUCT_CONFIG.price, orderId: data?.orderId, revenue: data?.revenue }), getSessionId: () => sessionId };
})();
