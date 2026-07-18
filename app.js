/* ============================================================
   VG Shop — Mochila/Bolsón Impermeable 2 en 1 · Lógica de la landing
   HTML5 + CSS + JavaScript Vanilla (sin librerías salvo Leaflet)
   Reutiliza la infraestructura compartida: Supabase (pedidos_web),
   edge function track-visitor, Meta Pixel, GA4, GTM, Clarity, Telegram.
   ============================================================ */
(function () {
  'use strict';

  const CFG = window.PRODUCT_CONFIG;
  const CITIES = window.PY_CITIES || [];
  const DELIVERY = window.DELIVERY_CITIES || [];
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const fmt = (n) => 'Gs. ' + Number(n).toLocaleString('es-PY');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const norm = (s) => (s || '').toString().trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* ---------- estado ---------- */
  const state = {
    qty: 1,
    colorIdx: 0,
    galIdx: 0,
    heroIdx: 0,
    viewers: rand(CFG.urgency.viewersMin, CFG.urgency.viewersMax),
    formStarted: false,
    submitting: false
  };
  const color = () => CFG.colors[state.colorIdx];

  /* ---------- feature flags (config + overrides locales) ---------- */
  const FKEY = 'mb_features';
  let features = Object.assign({}, CFG.features);
  try { features = Object.assign(features, JSON.parse(localStorage.getItem(FKEY) || '{}')); } catch (e) {}

  function applyFeatures() {
    $$('[data-f]').forEach((el) => {
      const key = el.getAttribute('data-f');
      if (key in features) el.style.display = features[key] ? '' : 'none';
    });
    document.body.classList.toggle('has-sticky', !!features.stickyMobileBar);
  }
  function setFeature(key, val) {
    features[key] = val;
    try {
      const saved = JSON.parse(localStorage.getItem(FKEY) || '{}');
      saved[key] = val; localStorage.setItem(FKEY, JSON.stringify(saved));
    } catch (e) {}
    applyFeatures();
  }

  /* ---------- acento dinámico según color ---------- */
  function applyAccent() {
    const c = color();
    const root = document.documentElement;
    if (c.id === 'verde') {
      root.style.setProperty('--accent', 'var(--verde-deep)');
      root.style.setProperty('--accent-soft', '#eaf3ee');
    } else {
      root.style.setProperty('--accent', 'var(--celeste-deep)');
      root.style.setProperty('--accent-soft', '#eef0f6');
    }
  }

  /* ---------- precios estáticos ---------- */
  function paintStaticPrices() {
    const price = fmt(CFG.price), old = fmt(CFG.oldPrice);
    ['#heroNow', '#finalPrice', '#smPrice', '#sumUnit'].forEach((s) => { const el = $(s); if (el) el.textContent = price; });
    ['#heroOld'].forEach((s) => { const el = $(s); if (el) el.textContent = old; });
  }

  /* ---------- lazy load ---------- */
  function initLazy() {
    const load = (img) => {
      if (img.dataset.loaded || !img.dataset.src) return;
      img.dataset.loaded = '1';
      img.src = img.dataset.src;
      const done = () => { const sk = img.closest('.skeleton'); if (sk) sk.classList.remove('skeleton'); };
      img.addEventListener('load', () => { img.classList.add('loaded'); done(); }, { once: true });
      img.addEventListener('error', done, { once: true });
    };
    const check = () => {
      const margin = 400;
      $$('img.lazy-img').forEach((img) => {
        if (img.dataset.loaded) return;
        const r = img.getBoundingClientRect();
        if (r.top < window.innerHeight + margin && r.bottom > -margin) load(img);
      });
    };
    let ticking = false;
    const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { check(); ticking = false; }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', () => setTimeout(() => $$('img.lazy-img').forEach(load), 1200));
    window.__loadLazyIn = (root) => $$('img.lazy-img', root).forEach(load);
    check();
  }

  /* ---------- reveal on scroll ---------- */
  function initReveal() {
    const els = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.style.transitionDelay = (e.target.getAttribute('data-delay') || 0) + 'ms';
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- header scrolled ---------- */
  function initHeader() {
    const h = $('#header');
    const on = () => h.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', on, { passive: true });
    on();
  }

  /* ---------- smooth scroll links ---------- */
  function initScrollLinks() {
    $$('[data-scroll]').forEach((el) => el.addEventListener('click', (e) => {
      e.preventDefault();
      const t = $(el.getAttribute('data-scroll'));
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }

  /* ============================================================
     SELECTOR DE COLOR
     ============================================================ */
  function buildSwatches() {
    const wrap = $('#swatches');
    wrap.innerHTML = CFG.colors.map((c, i) => (
      '<button class="swatch' + (i === 0 ? ' active' : '') + '" data-color="' + i + '" ' +
      'style="--sw:' + c.swatch + '" aria-label="' + c.name + '" title="' + c.name + '"></button>'
    )).join('');
    $$('.swatch', wrap).forEach((b) => b.addEventListener('click', () => selectColor(parseInt(b.dataset.color), true)));

    // mini swatches del checkout
    const mini = $('#miniSwatches');
    mini.innerHTML = CFG.colors.map((c, i) => (
      '<button class="mini-sw' + (i === 0 ? ' active' : '') + '" data-color="' + i + '">' +
      '<span class="c" style="background:' + c.swatch + '"></span>' + c.name + '</button>'
    )).join('');
    $$('.mini-sw', mini).forEach((b) => b.addEventListener('click', () => selectColor(parseInt(b.dataset.color), true)));
  }

  function selectColor(idx, fromUser) {
    state.colorIdx = clamp(idx, 0, CFG.colors.length - 1);
    const c = color();
    // hero
    const heroImg = $('#heroImg');
    if (heroImg) {
      heroImg.classList.add('swapping');
      setTimeout(() => {
        heroImg.src = c.hero; heroImg.dataset.loaded = '1'; heroImg.classList.add('loaded');
        heroImg.closest('.skeleton') && heroImg.closest('.skeleton').classList.remove('skeleton');
        heroImg.classList.remove('swapping');
      }, 180);
    }
    $('#colorName').textContent = ' ' + c.name;
    $$('.swatch').forEach((el, k) => el.classList.toggle('active', k === state.colorIdx));
    $$('.mini-sw').forEach((el, k) => el.classList.toggle('active', k === state.colorIdx));
    // checkout summary
    $('#sumImg') && ($('#sumImg').src = c.hero);
    $('#sumColorMeta') && ($('#sumColorMeta').textContent = 'Color: ' + c.name);
    // galería + miniaturas del hero
    rebuildGallery();
    renderHeroThumbs();
    applyAccent();
    if (fromUser) track('select_color', { color: c.name });
  }

  /* ---------- miniaturas del hero (seleccionan la imagen principal) ---------- */
  function renderHeroThumbs() {
    const g = currentGallery();
    state.heroIdx = 0;
    const wrap = $('#heroThumbs');
    if (!wrap) return;
    wrap.innerHTML = g.map((src, i) => (
      '<button class="hero-thumb' + (i === 0 ? ' active' : '') + '" data-h="' + i + '" role="tab" aria-label="Ver imagen ' + (i + 1) + '">' +
      '<img src="' + src + '" alt="Vista ' + (i + 1) + '" loading="lazy"></button>'
    )).join('');
    $$('.hero-thumb', wrap).forEach((b) => b.addEventListener('click', () => selectHeroImage(parseInt(b.dataset.h))));
  }
  function selectHeroImage(i) {
    const g = currentGallery();
    state.heroIdx = clamp(i, 0, g.length - 1);
    const heroImg = $('#heroImg');
    heroImg.classList.add('swapping');
    setTimeout(() => {
      heroImg.src = g[state.heroIdx];
      heroImg.dataset.loaded = '1'; heroImg.classList.add('loaded');
      const sk = heroImg.closest('.skeleton'); if (sk) sk.classList.remove('skeleton');
      heroImg.classList.remove('swapping');
    }, 160);
    $$('#heroThumbs .hero-thumb').forEach((el, k) => el.classList.toggle('active', k === state.heroIdx));
  }

  /* ============================================================
     GALERÍA + LIGHTBOX
     ============================================================ */
  function currentGallery() { return color().gallery; }

  function rebuildGallery() {
    const g = currentGallery();
    state.galIdx = 0;
    const main = $('#galleryImg');
    main.src = g[0]; main.dataset.loaded = '1';
    const thumbs = $('#thumbs');
    thumbs.innerHTML = g.map((src, i) => (
      '<div class="gthumb' + (i === 0 ? ' active' : '') + '" data-g="' + i + '"><img src="' + src + '" alt="Miniatura ' + (i + 1) + '" loading="lazy"></div>'
    )).join('');
    $$('.gthumb', thumbs).forEach((t) => t.addEventListener('click', () => selectGallery(parseInt(t.dataset.g))));
  }
  function selectGallery(i) {
    const g = currentGallery();
    state.galIdx = clamp(i, 0, g.length - 1);
    $('#galleryImg').src = g[state.galIdx];
    $$('.gthumb').forEach((el, k) => el.classList.toggle('active', k === state.galIdx));
  }

  function initGalleryEvents() {
    const openLb = () => openLightbox(state.galIdx);
    const gm = $('#galleryMain');
    gm.addEventListener('click', openLb);
    gm.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(); } });
  }

  let lbBuilt = false;
  function ensureLightbox() {
    if (lbBuilt) return;
    lbBuilt = true;
    const lb = document.createElement('div');
    lb.className = 'lightbox'; lb.id = 'lightbox';
    lb.innerHTML =
      '<button class="lb-close" id="lbClose" aria-label="Cerrar">✕</button>' +
      '<button class="lb-nav lb-prev" id="lbPrev" aria-label="Anterior">‹</button>' +
      '<img class="lb-img" id="lbImg" alt="Imagen ampliada">' +
      '<button class="lb-nav lb-next" id="lbNext" aria-label="Siguiente">›</button>' +
      '<div class="lb-thumbs" id="lbThumbs"></div>';
    document.body.appendChild(lb);
    const close = () => { lb.classList.remove('show'); document.body.classList.remove('no-scroll'); };
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => setLb(state.galIdx - 1));
    $('#lbNext').addEventListener('click', () => setLb(state.galIdx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('show')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') setLb(state.galIdx - 1);
      if (e.key === 'ArrowRight') setLb(state.galIdx + 1);
    });
    const img = $('#lbImg');
    let sx = 0;
    img.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    img.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 45) setLb(state.galIdx + (dx < 0 ? 1 : -1));
    });
  }
  function setLb(i) {
    const g = currentGallery();
    state.galIdx = (i + g.length) % g.length;
    $('#lbImg').src = g[state.galIdx];
    const th = $('#lbThumbs');
    th.innerHTML = g.map((src, k) => '<img src="' + src + '" data-g="' + k + '" class="' + (k === state.galIdx ? 'active' : '') + '" alt="Miniatura ' + (k + 1) + '">').join('');
    $$('img', th).forEach((el) => el.addEventListener('click', () => setLb(parseInt(el.dataset.g))));
    selectGallery(state.galIdx);
  }
  function openLightbox(i) {
    ensureLightbox();
    $('#lightbox').classList.add('show');
    document.body.classList.add('no-scroll');
    setLb(i);
  }

  /* ============================================================
     CONVERTIBLE (tabs)
     ============================================================ */
  const MODE_DESC = [
    'Correas acolchadas y ocultables: llevalo cómodo en la espalda cuando necesitás las manos libres, en el gym o la facultad.',
    'Guardá las correas, tomá la manija o la correa de hombro y convertilo en un bolso de mano elegante para el trabajo o un viaje corto.'
  ];
  function initConvertTabs() {
    $$('.mode-tab').forEach((t) => t.addEventListener('click', () => {
      const m = parseInt(t.dataset.mode);
      $$('.mode-tab').forEach((el) => el.classList.remove('active'));
      t.classList.add('active');
      $('#modeDesc').textContent = MODE_DESC[m];
    }));
  }

  /* ============================================================
     BENEFICIOS
     ============================================================ */
  const BENEFITS = [
    { i: 'drop', t: '100% Impermeable', d: 'Tela recubierta que repele el agua y protege tus cosas de la lluvia y la humedad.' },
    { i: 'shoe', t: 'Compartimento de zapatos', d: 'Espacio inferior separado y ventilado para championes, botines o ropa húmeda.' },
    { i: 'swap', t: 'Convertible 2 en 1', d: 'De mochila a bolso de mano en segundos, con correas que se guardan.' },
    { i: 'box', t: 'Gran capacidad', d: 'Espacio de sobra para tu muda de ropa, notebook, botella y todo lo del día.' },
    { i: 'shield', t: 'Material resistente', d: 'Costuras reforzadas, cierres robustos y tela de alta densidad que aguanta el uso diario.' },
    { i: 'star', t: 'Diseño premium', d: 'Líneas limpias y colores modernos. Se ve tan bien en el gym como en la oficina.' }
  ];
  const ICONS = {
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
    shoe: '<path d="M2 17h13l4-2 3 1v2H2zM2 17v-4l4-1 2 2h3"/>',
    swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8"/>',
    shield: '<path d="M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/>',
    star: '<path d="M12 3l2.9 6 6.1.9-4.5 4.3 1 6.1L12 17.8 6.5 20.3l1-6.1L3 9.9 9.1 9z"/>'
  };
  function renderBenefits() {
    $('#benefitsGrid').innerHTML = BENEFITS.map((b) => (
      '<div class="benefit" data-reveal>' +
        '<div class="ic-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICONS[b.i] + '</svg></div>' +
        '<h3>' + b.t + '</h3><p>' + b.d + '</p>' +
      '</div>'
    )).join('');
  }

  /* ============================================================
     COMPARATIVA
     ============================================================ */
  const COMPARE = [
    ['Impermeable de verdad', true, false],
    ['Se convierte en mochila y bolso', true, false],
    ['Compartimento separado para zapatos', true, false],
    ['Gran capacidad para viajes', true, 'depende'],
    ['Material resistente reforzado', true, false],
    ['Envío gratis + pago al recibir', true, false]
  ];
  const CK = '<svg class="ic-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6L9 17l-5-5"/></svg>';
  const CR = '<svg class="ic-cross" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M18 6L6 18M6 6l12 12"/></svg>';
  function renderCompare() {
    $('#compareBody').innerHTML = COMPARE.map((r) => {
      const other = r[2] === true ? CK : r[2] === 'depende' ? '<span style="font-size:.82rem;color:var(--muted-2)">A veces</span>' : CR;
      return '<tr><td class="feat">' + r[0] + '</td><td class="us">' + (r[1] ? CK : CR) + '</td><td class="other">' + other + '</td></tr>';
    }).join('');
  }

  /* ============================================================
     TESTIMONIOS
     ============================================================ */
  const TESTIMONIALS = [
    { n: 'Lucía Benítez', c: 'Asunción', ini: 'LB', bg: '#6d7cab', t: 'Lo uso para el gym y para viajar. El compartimento de zapatos es genial, no mezclo los championes con la ropa. Encima llegó impecable y pagué al recibir.' },
    { n: 'Rodrigo Núñez', c: 'San Lorenzo', ini: 'RN', bg: '#6ea283', t: 'Es enorme por dentro pero no se ve exagerado. Lo llevé de mochila a la facultad y de bolso a una reunión. La tela realmente no se moja.' },
    { n: 'María Ayala', c: 'Luque', ini: 'MA', bg: '#b07d9e', t: 'La calidad se siente premium, parece de marca cara. El verde menta es hermoso en persona. Súper recomendable para viajes de fin de semana.' },
    { n: 'Diego Rojas', c: 'Capiatá', ini: 'DR', bg: '#4338ca', t: 'Cabe todo: notebook, ropa, botella y hasta un par de zapatos aparte. Las correas se esconden y queda como bolso. Muy práctico.' },
    { n: 'Patricia Duarte', c: 'Fernando de la Mora', ini: 'PD', bg: '#0e7490', t: 'Me sorprendió lo resistente que es. Cierres firmes y costuras bien hechas. Llegó rapidísimo con envío gratis. Volvería a comprar sin dudar.' },
    { n: 'Fernando López', c: 'Encarnación', ini: 'FL', bg: '#9333ea', t: 'Perfecto para el que entrena. Guardo la ropa sudada en el compartimento de abajo y listo. Lo pedí en celeste y quedé fascinado.' }
  ];
  function renderTestimonials() {
    $('#testiGrid').innerHTML = TESTIMONIALS.map((t) => (
      '<div class="testi-card">' +
        '<div class="stars">★★★★★</div><p>"' + t.t + '"</p>' +
        '<div class="testi-foot">' +
          '<div class="avatar" style="background:' + t.bg + '">' + t.ini + '</div>' +
          '<div><div class="nm">' + t.n + '</div><div class="ct">📍 ' + t.c + '</div></div>' +
          '<span class="verified">✓ Verificado</span>' +
        '</div>' +
      '</div>'
    )).join('');
  }

  /* ============================================================
     FAQ
     ============================================================ */
  const FAQS = [
    { q: '¿Es realmente impermeable?', a: 'Sí. La tela tiene un recubrimiento que repele el agua y protege el contenido de la lluvia y la humedad. Para lluvia intensa recomendamos cerrar bien todos los cierres.' },
    { q: '¿Cómo se convierte de mochila a bolso?', a: 'Las correas de mochila son acolchadas y se guardan en un compartimento trasero. Al ocultarlas, usás la manija superior o la correa de hombro desmontable y queda como bolso de mano.' },
    { q: '¿Qué tan grande es? ¿Sirve para viajes?', a: 'Tiene gran capacidad: entra una muda completa de ropa, notebook, artículos de higiene, botella y un par de zapatos en el compartimento inferior. Ideal para viajes de fin de semana, gym y uso diario.' },
    { q: '¿Qué colores hay disponibles?', a: 'Está disponible en Celeste y Verde Menta. Podés elegir tu color al momento de hacer el pedido.' },
    { q: '¿Cómo y cuándo pago?', a: 'Pagás en efectivo cuando recibís el producto (pago contra entrega). No necesitás abonar nada por adelantado.' },
    { q: '¿Hacen envíos a todo el país?', a: 'Sí, el envío es GRATIS a todo Paraguay. En Asunción y Central coordinamos delivery a domicilio; al interior enviamos por transportadora, también sin costo adicional para vos.' },
    { q: '¿Tiene garantía?', a: 'Sí. Contás con garantía de calidad. Si el producto llega con algún defecto de fábrica, lo reemplazamos sin costo.' }
  ];
  function renderFaq() {
    const f = $('#faq');
    f.innerHTML = FAQS.map((it) => (
      '<div class="faq-item">' +
        '<div class="faq-q"><div class="q">' + it.q + '</div><div class="faq-icon"></div></div>' +
        '<div class="faq-a"><p>' + it.a + '</p></div>' +
      '</div>'
    )).join('');
    $$('.faq-item', f).forEach((item) => {
      item.addEventListener('click', () => {
        const open = item.classList.contains('open');
        $$('.faq-item', f).forEach((el) => el.classList.remove('open'));
        if (!open) item.classList.add('open');
      });
    });
  }

  /* ============================================================
     CANTIDAD + RESUMEN
     ============================================================ */
  function updateSummary() {
    const total = CFG.price * state.qty;
    $('#qtyVal').textContent = state.qty;
    $$('#sumQty, #sumQty2').forEach((el) => el.textContent = state.qty);
    $$('#sumSub, #sumSub2').forEach((el) => el.textContent = fmt(total));
    $$('#sumTotal, #sumTotal2').forEach((el) => el.textContent = fmt(total));
  }
  function bumpQty() { const el = $('#qtyVal'); el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 200); }
  function initQty() {
    $('#qtyInc').addEventListener('click', () => { state.qty = clamp(state.qty + 1, 1, 9); bumpQty(); updateSummary(); });
    $('#qtyDec').addEventListener('click', () => { state.qty = clamp(state.qty - 1, 1, 9); bumpQty(); updateSummary(); });
    updateSummary();
  }

  /* ---------- personas viendo ---------- */
  function initViewers() {
    const el = $('#viewersCount'); if (!el) return;
    el.textContent = state.viewers;
    if (!features.liveViewers) return;
    setInterval(() => {
      state.viewers = clamp(state.viewers + rand(-2, 2), CFG.urgency.viewersMin, CFG.urgency.viewersMax);
      el.textContent = state.viewers;
    }, rand(6000, 10000));
  }

  /* ---------- compras recientes ---------- */
  const FIRST_NAMES = ['Carlos', 'Ana', 'Pedro', 'María', 'Jorge', 'Lucía', 'Diego', 'Sofía', 'Miguel', 'Patricia', 'Rodrigo', 'Fernando', 'Gabriela', 'Laura'];
  function initRecent() {
    if (!features.recentPurchases) return;
    const t = $('#recentToast');
    const show = () => {
      $('#rtName').textContent = FIRST_NAMES[rand(0, FIRST_NAMES.length - 1)] + ' de ' + CITIES[rand(0, CITIES.length - 1)];
      $('#rtSub').textContent = 'compró hace ' + rand(3, 24) + ' minutos';
      t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 5000);
      setTimeout(show, rand(14000, 26000));
    };
    setTimeout(show, 8000);
  }

  /* ---------- sticky + back to top ---------- */
  function initScrollUI() {
    const sticky = $('#stickyBuy'), top = $('#backTop'), comprar = $('#comprar');
    const onScroll = () => {
      const y = window.scrollY;
      const nearForm = comprar && comprar.getBoundingClientRect().top < window.innerHeight * 0.9;
      if (features.stickyMobileBar && sticky) sticky.classList.toggle('show', y > 640 && !nearForm && window.innerWidth <= 640);
      if (features.backToTop && top) top.classList.toggle('show', y > 800);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    onScroll();
  }

  /* ============================================================
     CHECKOUT (2 pasos)
     ============================================================ */
  function setStep(n) {
    $('#step1').style.display = n === 1 ? '' : 'none';
    $('#step2').style.display = n === 2 ? '' : 'none';
    $$('.stepper .st').forEach((el) => el.classList.toggle('on', parseInt(el.dataset.s) <= n));
    $('#stepTitle').textContent = n === 1 ? 'Confirmá tu pedido' : 'Tus datos de entrega';
    $('#stepLabel').textContent = n === 1 ? 'Paso 1 de 2 · Producto' : 'Paso 2 de 2 · Envío';
    $('.modal-card').scrollTop = 0;
  }
  function openCheckout() {
    $('#checkoutModal').classList.add('show');
    document.body.classList.add('no-scroll');
    setStep(1);
    updateSummary();
    if (window.__loadLazyIn) window.__loadLazyIn($('#checkoutModal'));
    track('begin_checkout');
  }
  function closeCheckout() {
    $('#checkoutModal').classList.remove('show');
    if (!$('#success').classList.contains('show') && !$('#mapModal').classList.contains('show')) {
      document.body.classList.remove('no-scroll');
    }
  }
  function initCTAs() {
    $$('[data-cta]').forEach((b) => b.addEventListener('click', () => {
      track('click_cta', { location: b.getAttribute('data-cta') });
      openCheckout();
    }));
    $('#checkoutClose').addEventListener('click', closeCheckout);
    $('#checkoutModal').addEventListener('click', (e) => { if (e.target.id === 'checkoutModal') closeCheckout(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#checkoutModal').classList.contains('show') && !$('#mapModal').classList.contains('show')) closeCheckout();
    });
    $('#toStep2').addEventListener('click', () => {
      setStep(2);
      track('add_to_cart', { color: color().name });
      setTimeout(() => { const f = $('input[name="nombre"]'); if (f) f.focus({ preventScroll: true }); }, 250);
    });
    $('#backStep1').addEventListener('click', () => setStep(1));
  }

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = '⚠️ ' + msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3400);
  }

  /* ---------- validación ---------- */
  function isPhone(v) { return /^(?:\+595|0)?\d{8,10}$/.test(v.replace(/[\s\-()]/g, '')); }
  const VALIDATORS = {
    nombre: (v) => v.trim().length >= 3,
    telefono: (v) => isPhone(v),
    ciudad: (v) => v.trim().length >= 3,
    direccion: (v) => v.trim().length >= 4
  };
  function validateField(name, force) {
    const wrap = $('.field[data-field="' + name + '"]');
    if (!wrap) return true;
    const input = $('input', wrap);
    if (name === 'referencia') return true;
    const val = input.value;
    const ok = VALIDATORS[name] ? VALIDATORS[name](val) : val.trim().length > 0;
    wrap.classList.toggle('ok', ok);
    wrap.classList.toggle('err', !ok && (force || val.length > 0));
    return ok;
  }
  function initForm() {
    // datalists
    $('#cityList').innerHTML = CITIES.map((c) => '<option value="' + c + '">').join('');
    $$('.field input').forEach((input) => {
      const name = input.name;
      input.addEventListener('input', () => {
        if (!state.formStarted) { state.formStarted = true; track('form_started'); }
        if (name === 'ciudad') updateShipNote(input.value);
        if ($('.field[data-field="' + name + '"]').classList.contains('err')) validateField(name);
      });
      input.addEventListener('blur', () => { if (input.value) validateField(name); });
    });
  }
  function updateShipNote(city) {
    const isMetro = DELIVERY.some((c) => norm(c) === norm(city));
    const box = $('#shipNoteText');
    const note = $('#shipNote');
    const totalLabel = $('#totalLabel2');
    const interior = city.trim() && !isMetro;
    if (!city.trim()) {
      box.innerHTML = '<b>Envío gratis a todo el país</b>Coordinamos la entrega por WhatsApp apenas recibamos tu pedido.';
      note.classList.remove('warn');
      if (totalLabel) totalLabel.textContent = 'Total a pagar al recibir';
    } else if (isMetro) {
      box.innerHTML = '<b>🚚 Delivery a domicilio · GRATIS</b>Tu zona tiene entrega a domicilio en Asunción y Central. Pagás en efectivo al recibir.';
      note.classList.remove('warn');
      if (totalLabel) totalLabel.textContent = 'Total a pagar al recibir';
    } else {
      box.innerHTML = '<b>📦 Envío al interior por transportadora</b>El envío es <b style="display:inline">gratis</b>, pero para el interior el pago se realiza <b style="display:inline">por adelantado</b> antes de despachar. Coordinamos todo por WhatsApp.';
      note.classList.add('warn');
      if (totalLabel) totalLabel.textContent = 'Total a pagar por adelantado';
    }
  }

  /* ============================================================
     MAPA (Leaflet + Nominatim)
     ============================================================ */
  let leafMap = null, leafMarker = null, selectedMapLink = '';
  function mapsUrl(lat, lng) { return 'https://www.google.com/maps?q=' + lat.toFixed(6) + ',' + lng.toFixed(6); }
  function setMapLink(link) {
    selectedMapLink = link;
    const li = $('#mapLinkInput'), op = $('#mapOpenLink');
    if (li) li.value = link;
    if (op) op.href = link || 'https://www.google.com/maps';
  }
  function moveMap(lat, lng, zoom) {
    setMapLink(mapsUrl(lat, lng));
    if (!leafMap) return;
    leafMap.setView([lat, lng], zoom || leafMap.getZoom());
    if (!leafMarker) {
      leafMarker = L.marker([lat, lng], { draggable: true }).addTo(leafMap);
      leafMarker.on('dragend', () => { const p = leafMarker.getLatLng(); moveMap(p.lat, p.lng, leafMap.getZoom()); });
    } else { leafMarker.setLatLng([lat, lng]); }
  }
  function initMapInstance() {
    if (leafMap || typeof L === 'undefined') return;
    const def = [-25.2637, -57.5759];
    leafMap = L.map('mapPicker', { zoomControl: true }).setView(def, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(leafMap);
    leafMap.on('click', (e) => moveMap(e.latlng.lat, e.latlng.lng, leafMap.getZoom()));
    moveMap(def[0], def[1], 13);
  }
  function openMapModal() {
    $('#mapModal').classList.add('show');
    document.body.classList.add('no-scroll');
    initMapInstance();
    setTimeout(() => { if (leafMap) leafMap.invalidateSize(); }, 120);
  }
  function closeMapModal() {
    $('#mapModal').classList.remove('show');
    if ($('#checkoutModal').classList.contains('show')) return;
    document.body.classList.remove('no-scroll');
  }
  async function searchMapLocation() {
    const q = ($('#mapSearch').value || '').trim();
    const err = $('#mapError');
    if (!q) { err.textContent = 'Escribí una dirección o lugar para buscar.'; return; }
    err.textContent = 'Buscando ubicación…';
    try {
      const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q + ', Paraguay'));
      const data = await res.json();
      if (!data.length) { err.textContent = 'No encontramos esa dirección. Probá con otra referencia.'; return; }
      moveMap(Number(data[0].lat), Number(data[0].lon), 17);
      err.textContent = 'Tocá el mapa o arrastrá el pin para ajustar la ubicación exacta.';
    } catch (e) { err.textContent = 'No se pudo buscar. Tocá directamente el mapa para marcar la ubicación.'; }
  }
  function initMapPicker() {
    $('#openMapBtn').addEventListener('click', openMapModal);
    $$('[data-close-map]').forEach((b) => b.addEventListener('click', closeMapModal));
    $('#mapModal').addEventListener('click', (e) => { if (e.target.id === 'mapModal') closeMapModal(); });
    $('#mapSearchButton').addEventListener('click', searchMapLocation);
    $('#mapSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); searchMapLocation(); } });
    $('#mapLinkInput').addEventListener('input', (e) => setMapLink(e.target.value.trim()));
    $('#mapConfirm').addEventListener('click', () => {
      const link = ($('#mapLinkInput').value || '').trim() || selectedMapLink;
      $('#mapsInput').value = link;
      const btn = $('#openMapBtn');
      btn.classList.add('set');
      $('#mapBtnText').textContent = '✓ Ubicación marcada';
      closeMapModal();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#mapModal').classList.contains('show')) closeMapModal(); });
  }

  /* ============================================================
     ENVÍO DEL PEDIDO → Supabase (dispara Telegram por trigger)
     ============================================================ */
  function collectForm() {
    const g = (n) => ($('input[name="' + n + '"]') || {}).value || '';
    return {
      nombre: g('nombre').trim(), telefono: g('telefono').trim(), ciudad: g('ciudad').trim(),
      direccion: g('direccion').trim(), referencia: g('referencia').trim(), map: g('map').trim()
    };
  }
  function validateAll() {
    const fields = ['nombre', 'telefono', 'ciudad', 'direccion'];
    let firstBad = null;
    fields.forEach((f) => { if (!validateField(f, true) && !firstBad) firstBad = f; });
    if (firstBad) {
      const el = $('.field[data-field="' + firstBad + '"] input');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.focus({ preventScroll: true }), 300);
    }
    return !firstBad;
  }
  function orderNumber() { return '#PY' + Date.now().toString().slice(-6) + rand(10, 99); }

  async function saveOrder(order) {
    const r = await fetch(CFG.supabaseUrl + '/rest/v1/' + CFG.supabaseTable, {
      method: 'POST',
      headers: {
        apikey: CFG.supabaseAnonKey, Authorization: 'Bearer ' + CFG.supabaseAnonKey,
        'Content-Type': 'application/json', Prefer: 'return=minimal'
      },
      body: JSON.stringify(order)
    });
    if (!r.ok) throw new Error(await r.text().catch(() => 'error'));
  }

  async function confirmAndSubmit() {
    if (state.submitting) return;
    if (!validateAll()) { toast('Completá nombre, teléfono, ciudad y dirección'); return; }
    const data = collectForm();
    const c = color();
    const total = CFG.price * state.qty;
    const id = orderNumber();
    const isMetro = DELIVERY.some((z) => norm(z) === norm(data.ciudad));

    const refParts = ['Color: ' + c.name, 'Cantidad: ' + state.qty];
    if (data.referencia) refParts.push('Referencia: ' + data.referencia);
    if (isMetro) {
      refParts.push('Delivery a domicilio (metro)');
      refParts.push('PAGO CONTRA ENTREGA · Envío gratis');
    } else {
      refParts.push('Envío al INTERIOR por transportadora');
      refParts.push('⚠️ PAGO ANTICIPADO antes del envío · Envío gratis');
    }

    const order = {
      id: id,
      producto: CFG.name + ' — ' + c.name,
      precio: CFG.price,
      cantidad: state.qty,
      subtotal: total,
      ganancia: 0,
      nombre: data.nombre,
      telefono: data.telefono,
      correo: 'No informado',
      ci: 'No informado',
      departamento: '',
      ciudad: data.ciudad,
      direccion: data.direccion,
      referencia: refParts.join(' | '),
      ubicacion_maps: data.map || 'No informado',
      estado: 'Pendiente',
      origen: CFG.origin,
      created_at: new Date().toISOString()
    };

    track('form_submitted', { color: c.name });
    state.submitting = true;
    const btn = $('#confirmOrder');
    btn.classList.add('loading'); btn.disabled = true;
    try {
      await saveOrder(order);
    } catch (e) {
      console.error('[order] error', e);
      state.submitting = false; btn.classList.remove('loading'); btn.disabled = false;
      toast('No se pudo enviar el pedido. Revisá tu conexión e intentá de nuevo.');
      return;
    }
    state.submitting = false; btn.classList.remove('loading'); btn.disabled = false;
    $('#checkoutModal').classList.remove('show');
    showSuccess(order, c, data);
    track('purchase', { transaction_id: id, value: total, quantity: state.qty, color: c.name });
  }

  function showSuccess(order, c, data) {
    $('#successOrderNum').textContent = order.id;
    $('#successProduct').textContent = CFG.name;
    $('#successColor').textContent = c.name;
    $('#successQty').textContent = order.cantidad;
    $('#successTotal').textContent = fmt(order.subtotal);
    $('#successPhone').textContent = order.telefono;
    // Ajuste según zona (interior = pago anticipado antes del envío)
    const isMetro = DELIVERY.some((z) => norm(z) === norm(data.ciudad));
    const tl = $('#successTotalLabel'), st3 = $('#successStep3');
    if (isMetro) {
      if (tl) tl.textContent = 'Total (al recibir)';
      if (st3) st3.textContent = 'Pagás en efectivo cuando recibís tu bolso. ¡Así de simple!';
    } else {
      if (tl) tl.textContent = 'Total (pago anticipado)';
      if (st3) st3.textContent = 'Al ser envío al interior, coordinamos el pago por adelantado y luego despachamos por transportadora.';
    }
    // WhatsApp con resumen
    const msg = encodeURIComponent(
      'Hola! Acabo de hacer un pedido en VG Shop 🛍️\n\n' +
      'N° ' + order.id + '\n' + CFG.name + ' — ' + c.name + '\n' +
      'Cantidad: ' + order.cantidad + '\nTotal: ' + fmt(order.subtotal) + '\n' +
      'Nombre: ' + data.nombre + '\nCiudad: ' + data.ciudad
    );
    const wa = 'https://wa.me/' + CFG.whatsapp + '?text=' + msg;
    $('#successWhats').href = wa;
    const s = $('#success');
    s.classList.add('show'); s.scrollTop = 0;
    document.body.classList.add('no-scroll');
  }
  function initConfirmFlow() {
    $('#confirmOrder').addEventListener('click', confirmAndSubmit);
    $('#backHome').addEventListener('click', () => {
      $('#success').classList.remove('show');
      document.body.classList.remove('no-scroll');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      $('#orderForm').reset();
      $('#mapsInput').value = ''; selectedMapLink = '';
      $('#openMapBtn').classList.remove('set'); $('#mapBtnText').textContent = 'Marcar ubicación en el mapa (opcional)';
      $$('.field').forEach((f) => f.classList.remove('ok', 'err'));
      state.qty = 1; state.formStarted = false; updateSummary();
      updateShipNote('');
    });
  }

  /* ============================================================
     PANEL DE CONFIGURACIÓN (dev)
     ============================================================ */
  const FEATURE_LABELS = {
    announcementBar: 'Barra de anuncios',
    liveViewers: 'Personas viendo',
    recentPurchases: 'Compras recientes',
    stickyMobileBar: 'Barra fija mobile',
    floatingBenefits: 'Beneficios flotantes',
    backToTop: 'Botón volver arriba'
  };
  function initConfigPanel() {
    const rows = $('#cpRows');
    rows.innerHTML = Object.keys(FEATURE_LABELS).map((k) => (
      '<div class="cfg-row"><label for="cp_' + k + '">' + FEATURE_LABELS[k] + '</label>' +
      '<span class="switch"><input type="checkbox" id="cp_' + k + '" ' + (features[k] ? 'checked' : '') + '><span class="sl"></span></span></div>'
    )).join('');
    Object.keys(FEATURE_LABELS).forEach((k) => {
      $('#cp_' + k).addEventListener('change', (e) => { setFeature(k, e.target.checked); });
    });
    const panel = $('#configPanel'), cog = $('#cpCog');
    cog.addEventListener('click', () => panel.classList.add('show'));
    $('#cpClose').addEventListener('click', () => panel.classList.remove('show'));
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'C' || e.key === 'c')) { e.preventDefault(); panel.classList.toggle('show'); cog.classList.add('show'); }
    });
    const params = new URLSearchParams(location.search);
    if (params.get('config') === '1') { cog.classList.add('show'); panel.classList.add('show'); }
    try { if (Object.keys(JSON.parse(localStorage.getItem(FKEY) || '{}')).length) cog.classList.add('show'); } catch (e) {}
  }

  /* ============================================================
     ANALYTICS — dataLayer / gtag / Pixel + scroll depth
     ============================================================ */
  function track(event, params) {
    params = params || {};
    const payload = Object.assign({
      event: event, product: CFG.name, value: CFG.price * state.qty, currency: CFG.currency
    }, params);
    if (window.dataLayer) window.dataLayer.push(payload);
    if (typeof window.gtag === 'function') window.gtag('event', event, payload);
    if (window.VisitorTracker && typeof window.VisitorTracker.trackEcommerce === 'function') {
      window.VisitorTracker.trackEcommerce(event, { productName: CFG.name, productPrice: CFG.price, revenue: payload.value });
    }
    // Meta Pixel mapping
    if (typeof window.fbq === 'function') {
      const mp = { content_name: CFG.name, content_type: 'product', value: payload.value || CFG.price, currency: CFG.currency };
      if (event === 'view_content') window.fbq('track', 'ViewContent', mp);
      else if (event === 'add_to_cart') window.fbq('track', 'AddToCart', mp);
      else if (event === 'begin_checkout') { mp.quantity = state.qty; window.fbq('track', 'InitiateCheckout', mp); }
      else if (event === 'form_submitted') { mp.quantity = state.qty; window.fbq('track', 'Lead', mp); }
      else if (event === 'purchase') {
        mp.quantity = params.quantity || state.qty;
        if (params.transaction_id) window.fbq('track', 'Purchase', mp, { eventID: params.transaction_id });
        else window.fbq('track', 'Purchase', mp);
      }
    }
  }
  function initScrollDepth() {
    const marks = [25, 50, 75, 100]; const fired = new Set();
    window.addEventListener('scroll', () => {
      const h = document.documentElement;
      const pct = ((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100;
      marks.forEach((m) => { if (pct >= m && !fired.has(m)) { fired.add(m); track('scroll_depth', { depth: m }); } });
    }, { passive: true });
  }

  /* ============================================================
     VISITOR TRACKING — edge function track-visitor
     ============================================================ */
  function initVisitorTracking() {
    const URL = CFG.supabaseUrl, KEY = CFG.supabaseAnonKey;
    const TRACK = URL + '/functions/v1/track-visitor';
    let sid = sessionStorage.getItem('lp_session_id') || 'sess_' + Math.random().toString(36).slice(2, 15) + '_' + Date.now().toString(36);
    sessionStorage.setItem('lp_session_id', sid);
    let hb = null;
    function send(event, extra) {
      if (!URL || !KEY) return;
      fetch(TRACK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
        body: JSON.stringify(Object.assign({
          event: event, sessionId: sid, pageUrl: location.href, pageTitle: document.title,
          referrer: document.referrer, userAgent: navigator.userAgent, landingPage: CFG.origin
        }, extra || {})),
        keepalive: true
      }).catch(() => {});
    }
    window.VisitorTracker = { trackEcommerce: (event, data) => send('ecommerce_' + event, data) };
    send('pageview');
    hb = setInterval(() => { if (!document.hidden) send('heartbeat'); }, 15000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) send('hidden'); else send('visible'); });
    window.addEventListener('pagehide', () => { clearInterval(hb); send('leave'); });
  }

  /* ============================================================
     GTM + CLARITY (opcionales, sólo si hay ID configurado)
     ============================================================ */
  function isConfigured(v) { return Boolean(v) && !/^(PEGAR_AQUI|G-XXXX|GTM-XXXX|TU_|YOUR_|XXXX)/i.test(v); }
  function initGTM() {
    if (!isConfigured(CFG.gtmId)) return;
    (function (w, d, s, l, i) {
      w[l] = w[l] || []; w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      const f = d.getElementsByTagName(s)[0], j = d.createElement(s), dl = l !== 'dataLayer' ? '&l=' + l : '';
      j.async = true; j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
      f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', CFG.gtmId);
  }
  function initClarity() {
    if (!isConfigured(CFG.clarityId)) return;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CFG.clarityId);
  }

  /* ---------- misc ---------- */
  function initMisc() {
    const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
    const wa = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent('Hola! Quiero consultar por la Mochila/Bolsón 2 en 1 de VG Shop.');
    const fw = $('#footWhats'); if (fw) fw.href = wa;
  }

  /* ---------- init ---------- */
  function init() {
    applyAccent();
    paintStaticPrices();
    applyFeatures();
    buildSwatches();
    rebuildGallery();
    selectColor(0, false);
    initLazy();
    initReveal();
    initHeader();
    initScrollLinks();
    initGalleryEvents();
    initConvertTabs();
    renderBenefits();
    renderCompare();
    renderTestimonials();
    renderFaq();
    initQty();
    initViewers();
    initRecent();
    initScrollUI();
    initCTAs();
    initForm();
    initMapPicker();
    initConfirmFlow();
    initConfigPanel();
    initScrollDepth();
    initVisitorTracking();
    initGTM();
    initClarity();
    initMisc();
    // reveal beneficios recién creados
    initReveal();
    track('view_content');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
