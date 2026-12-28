// =============================================================================
// STATE.JS · Estado global compartido v6.0
// Soporta company_info, store_settings, categories, olfactory_families,
// fragrances, sizes, bottles, addons, hero_slides y referidos (?ref=CODIGO)
// =============================================================================
window.PLF = window.PLF || {};

(function (PLF) {
  const STORAGE_CART_KEY = 'plf_cart_v6';
  const STORAGE_CURR_KEY = 'plf_currency_v6';
  const STORAGE_NAME_KEY = 'plf_customer_name_v6';
  const STORAGE_REF_KEY = 'plf_ref_code_v6';

  PLF.COMPANY = {
    id: '',
    name: 'PERFUMES LA FÓRMULA',
    slogan: 'El secreto de dejar huella.',
    description: 'Alta perfumería de inspiración en formato portátil de 30 ml con presentaciones Extrait y Essentiel personalizables.',
    logoHorizontalUrl: '',
    logoStackedUrl: '',
    logoLightUrl: '',
    faviconUrl: '',
    colorPrimary: '#00B4D8',
    colorDeep: '#00485C',
    colorAbyss: '#002530',
    colorTint: '#E8F5F9',
    colorBg: '#FAFBFD',
    colorAccentWarm: '#DBC5A0',
    colorText: '#1B232B',
    phoneWhatsapp: '',
    phoneDisplay: '',
    email: '',
    addressLine: 'Barquisimeto, Edo. Lara',
    businessHours: 'Lun a Sáb · 9:00 AM – 7:00 PM',
    instagramUrl: '',
    tiktokUrl: '',
    facebookUrl: '',
    paymentMethods: ['USD', 'Pago Móvil BCV', 'Zinli', 'Binance Pay'],
    taxId: '',
  };

  PLF.PRESENTATIONS = {
    extrait: {
      id: 'extrait',
      name: 'Extrait',
      subtitle: 'Extrait de Parfum',
      desc: 'Duración prolongada 6–8 h',
      priceUSD: 0,
      baseDuration: '6–8 h',
      boostedDuration: '8–10 h',
    },
    essentiel: {
      id: 'essentiel',
      name: 'Essentiel',
      subtitle: 'Essentiel',
      desc: 'Frescura ligera 2–4 h',
      priceUSD: 0,
      baseDuration: '2–4 h',
      boostedDuration: '5–6 h',
    },
  };

  PLF.EXTRAS = {
    feromonas: {
      id: '',
      slug: 'feromonas',
      name: 'Refuerzo Feromonas',
      priceUSD: 0,
      desc: 'Toque magnético sutil que realza tu presencia',
    },
    dobleFijacion: {
      id: '',
      slug: 'doble_fijacion',
      name: 'Doble Fijación',
      priceUSD: 0,
      desc: 'Mayor intensidad, proyección y duración en piel',
    },
    comboUSD: 0,
    savingsUSD: 0,
  };

  // Defaults visuales mientras carga olfactory_families desde PocketBase
  PLF.DEFAULT_FAMILIES = [
    { id: 'all', pbId: '', slug: 'all', label: 'Todos', singular: 'Todos', desc: 'Explora todas las creaciones disponibles en nuestra colección.', iconKey: 'all', themeHex: '#00485C', imageUrl: '' },
    { id: 'dulce', pbId: '', slug: 'dulce', label: 'Dulces', singular: 'Dulce', desc: 'Vainilla cremosa, caramelo, praliné y ámbar envolvente.', iconKey: 'dulce', themeHex: '#6B4423', imageUrl: '' },
    { id: 'citrico', pbId: '', slug: 'citrico', label: 'Cítricos', singular: 'Cítrico', desc: 'Bergamota, toronja, mandarina y salida luminosa.', iconKey: 'citrico', themeHex: '#008CA8', imageUrl: '' },
    { id: 'amaderado', pbId: '', slug: 'amaderado', label: 'Amaderados', singular: 'Amaderado', desc: 'Cedro, cuero, vetiver y maderas nobles con carácter.', iconKey: 'amaderado', themeHex: '#3C2F28', imageUrl: '' },
    { id: 'floral', pbId: '', slug: 'floral', label: 'Florales', singular: 'Floral', desc: 'Peonía, flor de azahar, jazmín y pétalos delicados.', iconKey: 'floral', themeHex: '#8B4A62', imageUrl: '' },
    { id: 'fresco', pbId: '', slug: 'fresco', label: 'Frescos', singular: 'Fresco', desc: 'Brisa marina, notas limpias y frescura diaria.', iconKey: 'fresco', themeHex: '#0098B8', imageUrl: '' },
  ];

  PLF.FAMILIES = [...PLF.DEFAULT_FAMILIES];
  PLF.CATEGORIES = []; // Poblado desde colección `categories` (Diseñador, Árabe, etc.)

  PLF.GENDERS = [
    { id: 'all', label: 'Todos' },
    { id: 'Caballero', label: 'Caballero' },
    { id: 'Dama', label: 'Dama' },
    { id: 'Unisex', label: 'Unisex' },
  ];

  PLF.FRAGRANCES = [];
  PLF.HERO_SLIDES = [];
  PLF.SIZES = [];
  PLF.BOTTLES = [];
  PLF.ADDONS = [];

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function loadStringStorage(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (e) {
      return fallback;
    }
  }

  // Capturar código de referido (?ref=CODIGO) si llega desde campaña o revendedor
  function initReferralCode() {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = (params.get('ref') || '').trim().toUpperCase();
      if (ref) {
        localStorage.setItem(STORAGE_REF_KEY, ref);
        return ref;
      }
    } catch (e) {}
    return loadStringStorage(STORAGE_REF_KEY, '');
  }

  const savedCurrency = loadStringStorage(STORAGE_CURR_KEY, 'USD');

  PLF.state = {
    page: 'home',
    currency: savedCurrency === 'VES' ? 'VES' : 'USD',
    dbStatus: 'loading',
    dbErrorMsg: '',
    storeName: 'PERFUMES LA FÓRMULA',
    tagline: '',
    marqueeText: '',
    whatsappNumber: '',
    bcvRate: 0,
    bcvSource: 'Tasa oficial BCV vigente',
    bcvUpdatedAt: '',
    duoDiscountUSD: 0,
    trioDiscountUSD: 0,
    freeDeliveryMinUSD: 0,
    storeOpen: true,
    configWarning: '',
    referralCode: initReferralCode(),
    // Filtros de tienda
    categoryFilter: 'all',
    familyFilter: 'all',
    genderFilter: 'all',
    occasionFilter: 'all',
    noteFilter: '',
    sortBy: 'featured',
    searchQuery: '',
    searchOpen: false,
    // Hero
    heroIndex: 0,
    // Carrito y pedido
    cartOpen: false,
    isSubmittingOrder: false,
    customerName: loadStringStorage(STORAGE_NAME_KEY, ''),
    cart: loadJsonStorage(STORAGE_CART_KEY, []),
    // Detalle
    detailId: null,
    detailPres: 'extrait',
    detailSizeId: '',
    detailBottleId: '',
    detailFero: false,
    detailDf: false,
    detailQty: 1,
    // Test
    testOpen: false,
    testStep: 1,
    testAnswers: { gender: null, occasion: null, family: null, presence: null },
    testResults: [],
    testRecPres: 'extrait',
    testRecFero: false,
    testRecDf: false,
  };

  PLF.saveCart = function () {
    try { localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(PLF.state.cart)); } catch (e) {}
  };

  PLF.saveCurrency = function () {
    try { localStorage.setItem(STORAGE_CURR_KEY, PLF.state.currency); } catch (e) {}
  };

  PLF.saveCustomerName = function () {
    try { localStorage.setItem(STORAGE_NAME_KEY, PLF.state.customerName); } catch (e) {}
  };

  PLF.normalizeGender = function (raw) {
    const g = String(raw || '').trim().toLowerCase();
    if (g === 'masculino' || g === 'caballero' || g === 'hombre') return 'Caballero';
    if (g === 'femenino' || g === 'dama' || g === 'mujer') return 'Dama';
    return 'Unisex';
  };

  PLF.getSizeById = function (sizeId) {
    if (!sizeId) return null;
    return PLF.SIZES.find((s) => s.id === sizeId || s.slug === sizeId || s.label === sizeId) || null;
  };

  PLF.getDefaultSize = function () {
    if (!PLF.SIZES || PLF.SIZES.length === 0) return null;
    return (
      PLF.SIZES.find((s) => s.isDefault && s.available)
      || PLF.SIZES.find((s) => s.available && s.ml === 30)
      || PLF.SIZES.find((s) => s.available)
      || PLF.SIZES[0]
    );
  };

  PLF.getBottleById = function (bottleId) {
    if (!bottleId) return null;
    return PLF.BOTTLES.find((b) => b.id === bottleId || b.slug === bottleId || b.name === bottleId) || null;
  };

  PLF.getDefaultBottle = function () {
    if (!PLF.BOTTLES || PLF.BOTTLES.length === 0) return null;
    return (
      PLF.BOTTLES.find((b) => b.isDefault && b.available)
      || PLF.BOTTLES.find((b) => b.available)
      || null
    );
  };

  PLF.getPresentationPriceUSD = function (presId, sizeId = null) {
    const sizeObj = PLF.getSizeById(sizeId) || PLF.getDefaultSize();
    if (sizeObj) {
      if (presId === 'extrait' && sizeObj.extraitPrice > 0) return sizeObj.extraitPrice;
      if (presId === 'essentiel' && sizeObj.essentielPrice > 0) return sizeObj.essentielPrice;
    }
    return PLF.PRESENTATIONS[presId] ? PLF.PRESENTATIONS[presId].priceUSD : 0;
  };

  PLF.escapeHtml = function (str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  PLF.parseDbNumber = function (val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (typeof val === 'string') {
      const cleaned = val.trim().replace(/[^0-9.,-]/g, '').replace(',', '.');
      const num = parseFloat(cleaned);
      return Number.isFinite(num) ? num : 0;
    }
    return 0;
  };

  PLF.pickField = function (record, candidates) {
    if (!record || typeof record !== 'object') return undefined;
    for (const key of candidates) {
      if (record[key] !== undefined && record[key] !== null && record[key] !== '') {
        return record[key];
      }
    }
    const lowerMap = {};
    Object.keys(record).forEach((k) => {
      lowerMap[k.toLowerCase().trim()] = record[k];
    });
    for (const key of candidates) {
      const found = lowerMap[key.toLowerCase()];
      if (found !== undefined && found !== null && found !== '') {
        return found;
      }
    }
    return undefined;
  };

  PLF.formatUpdatedDate = function (isoStr) {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr.replace(' ', 'T'));
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('es-VE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return '';
    }
  };

  PLF.fmtUSD = function (val) {
    return `$${Number(val || 0).toFixed(2)}`;
  };

  PLF.fmtNumVE = function (val) {
    return Number(val || 0).toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  PLF.fmtVES = function (usd) {
    if (!PLF.state.bcvRate || PLF.state.bcvRate <= 0) return 'Bs. --';
    return `Bs. ${PLF.fmtNumVE(Number(usd || 0) * PLF.state.bcvRate)}`;
  };

  PLF.fmtActive = function (usd) {
    return PLF.state.currency === 'USD' ? PLF.fmtUSD(usd) : PLF.fmtVES(usd);
  };

  PLF.fmtAlt = function (usd) {
    return PLF.state.currency === 'USD' ? PLF.fmtVES(usd) : PLF.fmtUSD(usd);
  };

  PLF.calcExtras = function (fero, df) {
    if (fero && df) {
      return { extrasUSD: PLF.EXTRAS.comboUSD, savingsUSD: PLF.EXTRAS.savingsUSD, isCombo: true };
    }
    return {
      extrasUSD: (fero ? PLF.EXTRAS.feromonas.priceUSD : 0) + (df ? PLF.EXTRAS.dobleFijacion.priceUSD : 0),
      savingsUSD: 0,
      isCombo: false,
    };
  };

  PLF.getUnitPrice = function (presId, fero, df, sizeId = null, bottleId = null) {
    const baseUSD = PLF.getPresentationPriceUSD(presId, sizeId);
    const bottleObj = PLF.getBottleById(bottleId);
    const bottleExtraUSD = bottleObj && bottleObj.extraPrice > 0 ? bottleObj.extraPrice : 0;
    const ex = PLF.calcExtras(fero, df);
    return {
      baseUSD,
      bottleExtraUSD,
      ...ex,
      totalUSD: Number((baseUSD + bottleExtraUSD + ex.extrasUSD).toFixed(2)),
    };
  };

  PLF.generateOrderCode = function () {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'PLF-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };
})(window.PLF);
