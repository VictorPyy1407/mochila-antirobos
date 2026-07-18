/* ============================================================
   CONFIGURACIÓN DEL PRODUCTO — Mochila/Bolsón Impermeable 2 en 1
   VG Shop · Editá SOLO este archivo para precio, textos, IDs e imágenes.
   ============================================================ */
const PRODUCT_CONFIG = {
  id: "mochila-bolso-2en1",
  origin: "landing_mochila_bolso",
  category: "Mochilas y Bolsos",
  brand: "VG Shop",
  name: "Mochila/Bolsón Impermeable 2 en 1",
  shortName: "Mochila 2 en 1",

  // Precios (guaraníes, sin puntos). Precio único: envío incluido a todo el país.
  price: 210000,
  oldPrice: 290000,
  currency: "PYG",

  // ====== ANALYTICS (reutilizados de la infra VG Shop) ======
  metaPixelId: "2412226475899711",      // Meta Pixel real
  ga4Id: "G-8WM6CYEB73",                // GA4 real
  gtmId: "GTM-XXXXXXX",                 // ← PLACEHOLDER: pegá tu contenedor GTM (opcional)
  clarityId: "PEGAR_AQUI",              // ← PLACEHOLDER: pegá tu Microsoft Clarity ID (opcional)
  whatsapp: "595972738779",             // Contacto interior del país

  // ====== BACKEND (Supabase compartido con las demás landings) ======
  supabaseUrl: "https://roruinqorwgolcrhhmpm.supabase.co",
  supabaseAnonKey: "sb_publishable_aRPb1yNunMEheat00BxwtQ_Uft732KJ",
  supabaseTable: "pedidos_web",

  // ====== COLORES DISPONIBLES ======
  // El primer color es el que se muestra por defecto.
  colors: [
    {
      id: "celeste",
      name: "Celeste",
      swatch: "#aab4d4",
      hero: "img/PROD20260211_698cb3f10ae88.jpeg",
      gallery: [
        "img/PROD20260211_698cb3f10ae88.jpeg",
        "img/PROD20260211_698cb3f10bf51.jpeg",
        "img/PROD20260211_698cb3f10da66.jpeg"
      ]
    },
    {
      id: "verde",
      name: "Verde Menta",
      swatch: "#bcd6c8",
      hero: "img/PROD20260428_69f0bac669fee.jpg",
      gallery: [
        "img/PROD20260428_69f0bac669fee.jpg",
        "img/PROD20260428_69f0bac5c644c.jpg",
        "img/PROD20260428_69f0bac591fb4.jpg",
        "img/PROD20260428_69f0bac605b90.jpg"
      ]
    }
  ],

  // Imagen que explica lo convertible (vista 3 en 1)
  convertibleImage: "img/PROD20260428_69f0bac5c644c.jpg",

  // ====== PANEL DE FUNCIONES (premium: urgencia apagada por defecto) ======
  // Editable en vivo con ?config=1 o Ctrl+Shift+C
  features: {
    announcementBar: true,   // Barra superior con beneficios (sobria)
    liveViewers: false,      // "X personas viendo ahora"
    recentPurchases: false,  // Notificaciones de compras recientes
    stickyMobileBar: true,   // Barra fija de compra en mobile
    floatingBenefits: false, // Tarjetas de beneficios flotantes
    backToTop: true          // Botón "volver arriba"
  },

  urgency: {
    viewersMin: 8,
    viewersMax: 19
  }
};

// Ciudades de Paraguay para autocompletar y prueba social
const PY_CITIES = [
  "Asunción", "Ciudad del Este", "San Lorenzo", "Luque", "Capiatá",
  "Lambaré", "Fernando de la Mora", "Limpio", "Ñemby", "Encarnación",
  "Mariano Roque Alonso", "Villa Elisa", "Itauguá", "Caaguazú",
  "Coronel Oviedo", "Presidente Franco", "Villarrica", "Hernandarias",
  "San Antonio", "Concepción", "Pilar", "Caacupé", "Areguá",
  "Paraguarí", "Villa Hayes", "Itá", "Guarambaré", "Pedro Juan Caballero"
];

// Zonas con delivery a domicilio (el resto va por transportadora, igual sin costo extra)
const DELIVERY_CITIES = [
  "Asunción", "San Lorenzo", "Luque", "Capiatá", "Lambaré",
  "Fernando de la Mora", "Limpio", "Ñemby", "Mariano Roque Alonso",
  "Villa Elisa", "Itauguá", "San Antonio", "Areguá", "Itá",
  "Guarambaré", "Villa Hayes", "Ypané"
];

// Exponer en window
window.PRODUCT_CONFIG = PRODUCT_CONFIG;
window.PY_CITIES = PY_CITIES;
window.DELIVERY_CITIES = DELIVERY_CITIES;
