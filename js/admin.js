// =============================================================================
// ADMIN.JS · Panel Administrativo, Inventario y Reportes Semanales/Mensuales
// Conectado 100% a PocketBase v6.0 (Local o PocketBase Cloud)
// =============================================================================
window.ADMIN = (function () {
  const SESSION_KEY = 'plf_admin_session_v6';

  const state = {
    pbUrl: '',
    token: '',
    adminEmail: '',
    activeTab: 'reports',
    period: 'month', // 'week' | 'last_week' | 'month' | 'last_month' | '30d' | 'custom'
    dateFrom: '',
    dateTo: '',
    orderFilter: 'all',
    fragCatFilter: 'all',
    fragGenFilter: 'all',
    fragSearch: '',
    // Colecciones en memoria
    company: null,
    settings: null,
    categories: [],
    families: [],
    sizes: [],
    bottles: [],
    addons: [],
    fragrances: [],
    orders: [],
    orderItems: [],
    costs: [],
    movements: [],
    expenses: [],
  };

  function getDefaultPbUrl() {
    const cfg = (window.PLF_CONFIG && typeof window.PLF_CONFIG.PB_URL === 'string')
      ? window.PLF_CONFIG.PB_URL.trim().replace(/\/+$/, '')
      : '';
    if (cfg) return cfg;
    if (window.location.protocol === 'file:') return 'http://127.0.0.1:8090';
    const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
    const isDev = ['5500', '5501', '5502', '3000', '5173', '8080'].includes(window.location.port);
    if (isLocal && isDev) return 'http://127.0.0.1:8090';
    return window.location.origin;
  }

  function esc(v) {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function num(v) {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }

  function fmtUSD(v) {
    return `$${num(v).toFixed(2)}`;
  }

  function fmtBs(usd) {
    const rate = state.settings ? num(state.settings.bcv_rate) : 0;
    if (!rate) return 'Bs. --';
    return `Bs. ${(num(usd) * rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  let toastT = null;
  function toast(msg) {
    const el = document.getElementById('adminToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('is-visible'), 3000);
  }

  // ---------------------------------------------------------------------------
  // API POCKETBASE AUTENTICADA
  // ---------------------------------------------------------------------------
  async function pbReq(path, options = {}) {
    const url = `${state.pbUrl}${path}`;
    const headers = Object.assign({}, options.headers || {});
    if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
    if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers, cache: 'no-store' });
    if (res.status === 401) {
      logout();
      throw new Error('Sesión expirada. Inicia sesión nuevamente.');
    }
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (j && j.message) msg = j.message;
        if (j && j.data) {
          const det = Object.entries(j.data).map(([k, v]) => `${k}: ${v.message || v}`).join(' | ');
          if (det) msg += ` (${det})`;
        }
      } catch (e) {}
      throw new Error(msg);
    }
    if (res.status === 204) return null;
    return res.json();
  }

  async function pbList(col, qs = '?perPage=200') {
    try {
      const data = await pbReq(`/api/collections/${col}/records${qs}`);
      return Array.isArray(data.items) ? data.items : [];
    } catch (e) {
      if (String(e.message || '').includes('400')) {
        const data = await pbReq(`/api/collections/${col}/records?perPage=200`);
        return Array.isArray(data.items) ? data.items : [];
      }
      console.warn(`Error leyendo ${col}:`, e);
      return [];
    }
  }

  async function pbCreate(col, payload) {
    const body = payload instanceof FormData ? payload : JSON.stringify(payload);
    return pbReq(`/api/collections/${col}/records`, { method: 'POST', body });
  }

  async function pbUpdate(col, id, payload) {
    const body = payload instanceof FormData ? payload : JSON.stringify(payload);
    return pbReq(`/api/collections/${col}/records/${id}`, { method: 'PATCH', body });
  }

  async function pbDelete(col, id) {
    return pbReq(`/api/collections/${col}/records/${id}`, { method: 'DELETE' });
  }

  // ---------------------------------------------------------------------------
  // LOGIN / LOGOUT (Soporta PocketBase v0.23+ `_superusers` y v0.22 `admins`)
  // ---------------------------------------------------------------------------
  async function handleLogin(ev) {
    ev.preventDefault();
    const errEl = document.getElementById('loginError');
    const btn = document.getElementById('loginSubmitBtn');
    const rawUrl = (document.getElementById('loginPbUrl').value || '').trim().replace(/\/+$/, '');
    const email = (document.getElementById('loginEmail').value || '').trim();
    const password = document.getElementById('loginPassword').value || '';

    state.pbUrl = rawUrl || getDefaultPbUrl();
    errEl.style.display = 'none';
    btn.disabled = true;
    btn.textContent = 'Verificando...';

    try {
      let authData = null;
      // 1. PocketBase v0.23+
      const r1 = await fetch(`${state.pbUrl}/api/collections/_superusers/auth-with-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identity: email, password }),
      });
      if (r1.ok) {
        authData = await r1.json();
      } else {
        // 2. Fallback PocketBase v0.22
        const r2 = await fetch(`${state.pbUrl}/api/admins/auth-with-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identity: email, password }),
        });
        if (r2.ok) authData = await r2.json();
      }

      if (!authData || !authData.token) {
        throw new Error('Credenciales incorrectas o servidor PocketBase no accesible.');
      }

      state.token = authData.token;
      state.adminEmail = email;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        pbUrl: state.pbUrl,
        token: state.token,
        adminEmail: state.adminEmail,
      }));

      enterAdminUI();
    } catch (err) {
      errEl.textContent = err.message || 'Error al iniciar sesión.';
      errEl.style.display = 'block';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Ingresar al Panel';
    }
  }

  function logout() {
    state.token = '';
    sessionStorage.removeItem(SESSION_KEY);
    document.getElementById('adminApp').style.display = 'none';
    document.getElementById('adminLoginScreen').style.display = 'flex';
  }

  async function enterAdminUI() {
    document.getElementById('adminLoginScreen').style.display = 'none';
    document.getElementById('adminApp').style.display = 'flex';
    await reloadAll();
  }

  // ---------------------------------------------------------------------------
  // CARGA GLOBAL DE COLECCIONES
  // ---------------------------------------------------------------------------
  async function reloadAll() {
    document.getElementById('topbarMeta').textContent = `Sincronizando con ${state.pbUrl}...`;
    const [
      comp, sett, cats, fams, sizes, bottles, addons, frags, orders, orderItems, costs, movs, exps
    ] = await Promise.all([
      pbList('company_info', '?perPage=10'),
      pbList('store_settings', '?perPage=10'),
      pbList('categories', '?perPage=100&sort=sort_order,name'),
      pbList('olfactory_families', '?perPage=100&sort=sort_order,name'),
      pbList('sizes', '?perPage=100&sort=sort_order,ml'),
      pbList('bottles', '?perPage=100&sort=sort_order,name'),
      pbList('addons', '?perPage=100&sort=sort_order,name'),
      pbList('fragrances', '?perPage=200&sort=sort_order,name'),
      pbList('orders', '?perPage=500&sort=-created'),
      pbList('order_items', '?perPage=500&sort=-created'),
      pbList('cost_ledger', '?perPage=200'),
      pbList('stock_movements', '?perPage=200&sort=-created'),
      pbList('expenses', '?perPage=200&sort=-expense_date,-created'),
    ]);

    state.company = comp.find((r) => r.is_active) || comp[0] || null;
    state.settings = sett[sett.length - 1] || null;
    state.categories = cats;
    state.families = fams;
    state.sizes = sizes;
    state.bottles = bottles;
    state.addons = addons;
    state.fragrances = frags;
    state.orders = orders;
    state.orderItems = orderItems;
    state.costs = costs;
    state.movements = movs;
    state.expenses = exps;

    const compName = state.company ? state.company.company_name : 'PERFUMES LA FÓRMULA';
    document.getElementById('sidebarCompanyName').textContent = compName;
    document.getElementById('topbarMeta').textContent = `${state.pbUrl} · ${state.adminEmail}`;

    const rate = state.settings ? num(state.settings.bcv_rate) : 0;
    document.getElementById('topbarBcvPill').textContent = rate > 0 ? `BCV: Bs. ${rate.toFixed(2)}` : 'BCV: sin definir';

    const newOrdersCount = state.orders.filter((o) => o.status === 'nuevo').length;
    const badge = document.getElementById('navOrdersBadge');
    if (badge) {
      badge.textContent = String(newOrdersCount);
      badge.style.display = newOrdersCount > 0 ? 'inline-flex' : 'none';
    }

    const needsSeed = !state.company || state.categories.length === 0 || state.families.length === 0 || state.sizes.length === 0;
    document.getElementById('seedBanner').style.display = needsSeed ? 'flex' : 'none';

    renderActiveTab();
  }

  // ---------------------------------------------------------------------------
  // CARGA INICIAL EN 1 CLIC (SEED IDEMPOTENTE)
  // ---------------------------------------------------------------------------
  async function seedInitialData() {
    const btn = document.getElementById('seedBtn');
    btn.disabled = true;
    btn.textContent = 'Creando registros...';

    try {
      // 1. company_info
      if (!state.company) {
        await pbCreate('company_info', {
          company_name: 'PERFUMES LA FÓRMULA',
          slogan: 'El secreto de dejar huella.',
          description: 'Alta perfumería de inspiración en formato portátil de 30 ml con presentaciones Extrait y Essentiel personalizables.',
          color_primary: '#00B4D8',
          color_deep: '#00485C',
          color_abyss: '#002530',
          color_tint: '#E8F5F9',
          color_bg: '#FAFBFD',
          color_accent_warm: '#DBC5A0',
          color_text: '#1B232B',
          phone_whatsapp: '584120000000',
          phone_display: '+58 412-000-0000',
          address_line: 'Barquisimeto, Estado Lara',
          business_hours: 'Lun a Sáb · 9:00 AM – 7:00 PM',
          payment_methods: ['Pago Móvil', 'Efectivo USD', 'Zinli', 'Binance Pay'],
          is_active: true,
        });
      }

      // 2. store_settings
      if (!state.settings) {
        await pbCreate('store_settings', {
          bcv_rate: 52.00,
          marquee_text: 'ENVÍO EN BARQUISIMETO · PROBADOR EN PUERTA · TASA OFICIAL BCV · ALTA FIJACIÓN',
          extrait_price_default: 15,
          essentiel_price_default: 10,
          combo_extras_price_usd: 3,
          duo_discount_usd: 2,
          trio_discount_usd: 4,
          free_delivery_min_usd: 25,
          store_open: true,
        });
      }

      // 3. categories
      const catMap = {};
      state.categories.forEach((c) => { catMap[c.slug] = c.id; });
      const baseCats = [
        { slug: 'disenador', name: 'Diseñador', description: 'Tendencias icónicas de casas internacionales.', badge_hex: '#00485C', sort_order: 1, active: true },
        { slug: 'arabe', name: 'Árabe', description: 'Perfumería oriental intensa de alta proyección y estela.', badge_hex: '#745D3A', sort_order: 2, active: true },
      ];
      for (const c of baseCats) {
        if (!catMap[c.slug]) {
          const rec = await pbCreate('categories', c);
          catMap[c.slug] = rec.id;
        }
      }

      // 4. olfactory_families
      const famMap = {};
      state.families.forEach((f) => { famMap[f.slug] = f.id; });
      const baseFams = [
        { slug: 'amaderado', name: 'Amaderados', singular: 'Amaderado', description: 'Cedro, oud, cuero y maderas nobles con carácter.', icon_key: 'amaderado', theme_hex: '#3C2F28', sort_order: 1, active: true },
        { slug: 'dulce', name: 'Dulces', singular: 'Dulce', description: 'Vainilla cremosa, caramelo, praliné y ámbar envolvente.', icon_key: 'dulce', theme_hex: '#6B4423', sort_order: 2, active: true },
        { slug: 'fresco', name: 'Frescos', singular: 'Fresco', description: 'Brisa marina, notas limpias y frescura diaria.', icon_key: 'fresco', theme_hex: '#0098B8', sort_order: 3, active: true },
        { slug: 'floral', name: 'Florales', singular: 'Floral', description: 'Peonía, rosa, jazmín y pétalos delicados.', icon_key: 'floral', theme_hex: '#8B4A62', sort_order: 4, active: true },
        { slug: 'citrico', name: 'Cítricos', singular: 'Cítrico', description: 'Bergamota, toronja, mandarina y salida luminosa.', icon_key: 'citrico', theme_hex: '#008CA8', sort_order: 5, active: true },
      ];
      for (const f of baseFams) {
        if (!famMap[f.slug]) {
          const rec = await pbCreate('olfactory_families', f);
          famMap[f.slug] = rec.id;
        }
      }

      // 5. sizes
      if (state.sizes.length === 0) {
        const baseSizes = [
          { slug: '15ml', label: '15 ml', ml: 15, extrait_price: 9, essentiel_price: 6, extrait_oil_ml: 3, essentiel_oil_ml: 1.8, available: false, is_default: false, sort_order: 1 },
          { slug: '30ml', label: '30 ml', ml: 30, extrait_price: 15, essentiel_price: 10, extrait_oil_ml: 6, essentiel_oil_ml: 3.6, available: true, is_default: true, sort_order: 2 },
          { slug: '50ml', label: '50 ml', ml: 50, extrait_price: 22, essentiel_price: 15, extrait_oil_ml: 10, essentiel_oil_ml: 6, available: false, is_default: false, sort_order: 3 },
          { slug: '100ml', label: '100 ml', ml: 100, extrait_price: 38, essentiel_price: 26, extrait_oil_ml: 20, essentiel_oil_ml: 12, available: false, is_default: false, sort_order: 4 },
        ];
        for (const s of baseSizes) await pbCreate('sizes', s);
      }

      // 6. bottles
      if (state.bottles.length === 0) {
        const baseBottles = [
          { slug: 'negro-turquesa', name: 'Negro Clásico', color_hex: '#1C2026', glass_hex: '#E9EDF2', label_style: 'Diseñador Caballero', extra_price: 0, stock_units: 30, min_stock_alert: 8, available: true, is_default: true, sort_order: 1 },
          { slug: 'bronce-ambar', name: 'Bronce Árabe', color_hex: '#6B4C2A', glass_hex: '#EFE3CD', label_style: 'Árabe Caballero', extra_price: 0, stock_units: 25, min_stock_alert: 8, available: true, is_default: false, sort_order: 2 },
          { slug: 'cristal-plata', name: 'Cristal Plata', color_hex: '#8A94A0', glass_hex: '#EEF6F9', label_style: 'Diseñador Dama', extra_price: 0, stock_units: 25, min_stock_alert: 8, available: true, is_default: false, sort_order: 3 },
        ];
        for (const b of baseBottles) await pbCreate('bottles', b);
      }

      // 7. addons
      if (state.addons.length === 0) {
        await pbCreate('addons', { slug: 'feromonas', name: 'Refuerzo Feromonas', description: 'Toque magnético sutil que realza tu presencia', price_usd: 2, active: true, sort_order: 1 });
        await pbCreate('addons', { slug: 'doble_fijacion', name: 'Doble Fijación', description: 'Mayor intensidad, proyección y duración en piel', price_usd: 2, active: true, sort_order: 2 });
      }

      // 8. Sample fragrances (Diseñador + Árabe / Caballero + Dama + Unisex)
      if (state.fragrances.length === 0) {
        const samples = [
          { code: 'CD001', slug: 'sauvage-elixir', name: 'SAUVAGE ELIXIR', inspired_by: 'Dior Sauvage', category: catMap['disenador'], gender: 'Caballero', primary_family: famMap['fresco'], secondary_family: famMap['amaderado'], occasions: ['diario', 'trabajo', 'noche'], notes_list: ['Bergamota', 'Pimienta', 'Lavanda', 'Ambroxan'], intensity: 'alta', fixation_score: 5, sillage_score: 5, description: 'Fresco especiado con salida vibrante y fondo amaderado magnético.', quiz_reason: 'equilibra frescura limpia con gran presencia masculina', oil_stock_ml: 120, oil_min_ml_alert: 30, is_featured: true, is_bestseller: true, sort_order: 1, active: true },
          { code: 'CA001', slug: 'club-de-nuit', name: 'CLUB DE NUIT INTENSE', inspired_by: 'Armaf Club de Nuit', category: catMap['arabe'], gender: 'Caballero', primary_family: famMap['amaderado'], secondary_family: famMap['citrico'], occasions: ['noche', 'eventos', 'trabajo'], notes_list: ['Limón', 'Piña', 'Abedul Ahumado', 'Almizcle'], intensity: 'alta', fixation_score: 5, sillage_score: 5, description: 'Frutal ahumado potente de inspiración árabe con estela duradera.', quiz_reason: 'proyecta seguridad y carácter elegante durante horas', oil_stock_ml: 100, oil_min_ml_alert: 30, is_featured: true, is_bestseller: true, sort_order: 2, active: true },
          { code: 'DA001', slug: 'yara-lattafa', name: 'YARA ROSA', inspired_by: 'Lattafa Yara', category: catMap['arabe'], gender: 'Dama', primary_family: famMap['dulce'], secondary_family: famMap['floral'], occasions: ['diario', 'noche', 'eventos'], notes_list: ['Orquídea', 'Heliotropo', 'Vainilla', 'Almizcle'], intensity: 'media', fixation_score: 5, sillage_score: 4, description: 'Dulce cremoso tropical y envolvente, favorito indiscutible de la línea árabe femenina.', quiz_reason: 'su dulzura cremosa avainillada conquista sin empalagar', oil_stock_ml: 110, oil_min_ml_alert: 30, is_featured: true, is_bestseller: true, sort_order: 3, active: true },
          { code: 'DD001', slug: 'good-girl', name: 'GOOD GIRL NOIR', inspired_by: 'Carolina Herrera Good Girl', category: catMap['disenador'], gender: 'Dama', primary_family: famMap['floral'], secondary_family: famMap['dulce'], occasions: ['noche', 'eventos'], notes_list: ['Almendra', 'Jazmín Sambac', 'Haba Tonka', 'Cacao'], intensity: 'alta', fixation_score: 5, sillage_score: 5, description: 'Floral ambarado seductor con contraste de jazmín luminoso y cacao tostado.', quiz_reason: 'resalta la elegancia nocturna con estela inolvidable', oil_stock_ml: 90, oil_min_ml_alert: 30, is_featured: false, is_bestseller: true, sort_order: 4, active: true },
          { code: 'UA001', slug: 'khamrah-qahwa', name: 'KHAMRAH', inspired_by: 'Lattafa Khamrah', category: catMap['arabe'], gender: 'Unisex', primary_family: famMap['dulce'], secondary_family: famMap['amaderado'], occasions: ['noche', 'eventos'], notes_list: ['Canela', 'Dátiles', 'Praliné', 'Vainilla'], intensity: 'alta', fixation_score: 5, sillage_score: 5, description: 'Gourmand especiado cálido con notas licorosas de canela, dátiles y praliné.', quiz_reason: 'deja una huella cálida y adictiva ideal para salidas especiales', oil_stock_ml: 80, oil_min_ml_alert: 25, is_featured: false, is_bestseller: true, sort_order: 5, active: true },
          { code: 'UD001', slug: 'baccarat-540', name: 'ROUGE 540', inspired_by: 'MFK Baccarat Rouge 540', category: catMap['disenador'], gender: 'Unisex', primary_family: famMap['amaderado'], secondary_family: famMap['dulce'], occasions: ['eventos', 'noche', 'trabajo'], notes_list: ['Azafrán', 'Jazmín', 'Ámbar Gris', 'Cedro'], intensity: 'alta', fixation_score: 5, sillage_score: 5, description: 'Ámbar floral amaderado cristalino de lujo moderno.', quiz_reason: 'su estela sofisticada y única destaca en cualquier lugar', oil_stock_ml: 75, oil_min_ml_alert: 25, is_featured: false, is_bestseller: false, sort_order: 6, active: true },
        ];
        for (const s of samples) await pbCreate('fragrances', s);
      }

      // 9. Base cost_ledger
      if (state.costs.length === 0) {
        await pbCreate('cost_ledger', { item_type: 'base_presentation', label: 'Costo base 30 ml Extrait (esencia + perfumol + frasco + etiqueta)', presentation: 'extrait', unit_cost_usd: 4.50, notes: 'Ajusta según tus costos reales de compra' });
        await pbCreate('cost_ledger', { item_type: 'base_presentation', label: 'Costo base 30 ml Essentiel (esencia + perfumol + frasco + etiqueta)', presentation: 'essentiel', unit_cost_usd: 3.10, notes: 'Ajusta según tus costos reales de compra' });
        await pbCreate('cost_ledger', { item_type: 'addon', label: 'Costo extra Feromonas / Doble Fijación (por unidad)', presentation: 'general', unit_cost_usd: 0.45, notes: 'Costo estimado por dosis de aditivo' });
      }

      toast('¡Datos iniciales creados correctamente!');
      await reloadAll();
    } catch (err) {
      alert('Error cargando datos base: ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = '⚡ Cargar Datos Base';
    }
  }

  // ---------------------------------------------------------------------------
  // NAVEGACIÓN DE PESTAÑAS
  // ---------------------------------------------------------------------------
  const TAB_TITLES = {
    reports: 'Reportes Semanales y Mensuales',
    orders: 'Pedidos y Ventas',
    fragrances: 'Catálogo de Fragancias',
    taxonomy: 'Categorías y Familias Olfativas',
    catalog_opts: 'Tamaños, Frascos y Extras',
    inventory: 'Inventario, Costos y Gastos',
    company: 'Empresa, Logos y Colores de Marca',
  };

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.nav-item').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.tab === tab);
    });
    document.getElementById('topbarTitle').textContent = TAB_TITLES[tab] || 'Panel';
    toggleSidebar(false);
    renderActiveTab();
  }

  function toggleSidebar(open) {
    document.getElementById('adminSidebar')?.classList.toggle('is-open', Boolean(open));
  }

  function renderActiveTab() {
    const host = document.getElementById('adminContent');
    if (!host) return;
    if (state.activeTab === 'reports') renderReportsTab(host);
    else if (state.activeTab === 'orders') renderOrdersTab(host);
    else if (state.activeTab === 'fragrances') renderFragrancesTab(host);
    else if (state.activeTab === 'taxonomy') renderTaxonomyTab(host);
    else if (state.activeTab === 'catalog_opts') renderCatalogOptsTab(host);
    else if (state.activeTab === 'inventory') renderInventoryTab(host);
    else if (state.activeTab === 'company') renderCompanyTab(host);
  }

  // ---------------------------------------------------------------------------
  // 1. MÓDULO DE REPORTES SEMANALES Y MENSUALES
  // ---------------------------------------------------------------------------
  function getPeriodRange() {
    const now = new Date();
    const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
    const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

    if (state.period === 'week') {
      const day = (now.getDay() + 6) % 7; // Lunes = 0
      const start = new Date(now);
      start.setDate(now.getDate() - day);
      return { from: startOfDay(start), to: endOfDay(now), label: 'Semana Actual' };
    }
    if (state.period === 'last_week') {
      const day = (now.getDay() + 6) % 7;
      const end = new Date(now);
      end.setDate(now.getDate() - day - 1);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      return { from: startOfDay(start), to: endOfDay(end), label: 'Semana Pasada' };
    }
    if (state.period === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { from: startOfDay(start), to: endOfDay(end), label: 'Mes Pasado' };
    }
    if (state.period === '30d') {
      const start = new Date(now);
      start.setDate(now.getDate() - 29);
      return { from: startOfDay(start), to: endOfDay(now), label: 'Últimos 30 días' };
    }
    if (state.period === 'custom' && state.dateFrom && state.dateTo) {
      const f = new Date(`${state.dateFrom}T00:00:00`);
      const t = new Date(`${state.dateTo}T23:59:59`);
      return { from: f, to: t, label: `${state.dateFrom} al ${state.dateTo}` };
    }
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: startOfDay(start), to: endOfDay(now), label: 'Mes Actual' };
  }

  function setPeriod(p) {
    state.period = p;
    renderActiveTab();
  }

  function applyCustomDates() {
    state.dateFrom = document.getElementById('repFromDate')?.value || '';
    state.dateTo = document.getElementById('repToDate')?.value || '';
    if (state.dateFrom && state.dateTo) {
      state.period = 'custom';
      renderActiveTab();
    }
  }

  function estimateUnitCost(presentation, hasFero, hasDf) {
    const baseRow = state.costs.find((c) => c.item_type === 'base_presentation' && c.presentation === presentation);
    const addonRow = state.costs.find((c) => c.item_type === 'addon');
    const base = baseRow ? num(baseRow.unit_cost_usd) : (presentation === 'extrait' ? 4.5 : 3.1);
    const addUnit = addonRow ? num(addonRow.unit_cost_usd) : 0.45;
    return Number((base + (hasFero ? addUnit : 0) + (hasDf ? addUnit : 0)).toFixed(2));
  }

  function computeReportData() {
    const range = getPeriodRange();
    const validStatuses = ['confirmado', 'pagado', 'en_preparacion', 'entregado'];
    const allInRange = state.orders.filter((o) => {
      const d = new Date((o.paid_at || o.created || '').replace(' ', 'T'));
      return !isNaN(d.getTime()) && d >= range.from && d <= range.to;
    });

    const confirmedOrders = allInRange.filter((o) => validStatuses.includes(o.status));
    const pendingOrders = allInRange.filter((o) => o.status === 'nuevo');
    const confirmedIds = new Set(confirmedOrders.map((o) => o.id));
    const itemsInRange = state.orderItems.filter((it) => confirmedIds.has(it.order));

    const expensesInRange = state.expenses.filter((e) => {
      const d = new Date((e.expense_date || e.created || '').replace(' ', 'T'));
      return !isNaN(d.getTime()) && d >= range.from && d <= range.to;
    });

    const grossSalesUSD = confirmedOrders.reduce((a, o) => a + num(o.total_usd), 0);
    const totalBottles = itemsInRange.reduce((a, it) => a + (num(it.qty) || 1), 0);
    const totalCostUSD = confirmedOrders.reduce((a, o) => {
      if (num(o.total_cost_usd) > 0) return a + num(o.total_cost_usd);
      const its = itemsInRange.filter((x) => x.order === o.id);
      return a + its.reduce((s, it) => s + (num(it.unit_cost_usd) || estimateUnitCost(it.presentation, it.has_feromonas, it.has_doble_fijacion)) * (num(it.qty) || 1), 0);
    }, 0);
    const totalExpensesUSD = expensesInRange.reduce((a, e) => a + num(e.amount_usd), 0);
    const netProfitUSD = grossSalesUSD - totalCostUSD - totalExpensesUSD;
    const avgTicketUSD = confirmedOrders.length > 0 ? grossSalesUSD / confirmedOrders.length : 0;

    const catLookup = Object.fromEntries(state.categories.map((c) => [c.id, c.name]));
    const byCategory = {};
    const byGender = {};
    const byMatrix = {};
    const byFamily = {};
    const byFragrance = {};
    let extraitQty = 0, essentielQty = 0, feroQty = 0, dfQty = 0, testQty = 0;

    itemsInRange.forEach((it) => {
      const q = num(it.qty) || 1;
      const rev = num(it.line_total_usd);
      const catName = catLookup[it.category] || 'Sin categoría';
      const genName = it.gender_snapshot || 'Unisex';
      const matKey = `${catName} · ${genName}`;
      const famName = it.family_snapshot || 'Sin familia';
      const fragName = it.item_name_snapshot || 'Fragancia';

      byCategory[catName] = { qty: (byCategory[catName]?.qty || 0) + q, rev: (byCategory[catName]?.rev || 0) + rev };
      byGender[genName] = { qty: (byGender[genName]?.qty || 0) + q, rev: (byGender[genName]?.rev || 0) + rev };
      byMatrix[matKey] = { qty: (byMatrix[matKey]?.qty || 0) + q, rev: (byMatrix[matKey]?.rev || 0) + rev };
      byFamily[famName] = { qty: (byFamily[famName]?.qty || 0) + q, rev: (byFamily[famName]?.rev || 0) + rev };
      byFragrance[fragName] = { qty: (byFragrance[fragName]?.qty || 0) + q, rev: (byFragrance[fragName]?.rev || 0) + rev };

      if (it.presentation === 'essentiel') essentielQty += q;
      else extraitQty += q;
      if (it.has_feromonas) feroQty += q;
      if (it.has_doble_fijacion) dfQty += q;
      if (it.from_test) testQty += q;
    });

    const lowOil = state.fragrances.filter((f) => num(f.oil_min_ml_alert) > 0 && num(f.oil_stock_ml) <= num(f.oil_min_ml_alert));
    const lowBottles = state.bottles.filter((b) => num(b.min_stock_alert) > 0 && num(b.stock_units) <= num(b.min_stock_alert));

    return {
      range, confirmedOrders, pendingOrders, itemsInRange, expensesInRange,
      grossSalesUSD, totalBottles, totalCostUSD, totalExpensesUSD, netProfitUSD, avgTicketUSD,
      byCategory, byGender, byMatrix, byFamily, byFragrance,
      extraitQty, essentielQty, feroQty, dfQty, testQty,
      lowOil, lowBottles,
    };
  }

  function buildBarChartHTML(mapObj, emptyMsg = 'Sin ventas confirmadas en este período.') {
    const entries = Object.entries(mapObj).sort((a, b) => b[1].rev - a[1].rev);
    if (entries.length === 0) return `<p style="color:var(--muted); font-size:12px; margin:0;">${emptyMsg}</p>`;
    const maxRev = Math.max(...entries.map(([, v]) => v.rev), 1);
    return entries.map(([label, val]) => {
      const pct = Math.max(4, Math.round((val.rev / maxRev) * 100));
      return `
        <div class="bar-row">
          <div class="bar-row-head">
            <span>${esc(label)} <small style="color:var(--muted);">(${val.qty} u.)</small></span>
            <strong>${fmtUSD(val.rev)}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
        </div>
      `;
    }).join('');
  }

  function renderReportsTab(host) {
    const r = computeReportData();
    const marginPct = r.grossSalesUSD > 0 ? ((r.netProfitUSD / r.grossSalesUSD) * 100).toFixed(1) : '0.0';
    const compName = state.company ? state.company.company_name : 'PERFUMES LA FÓRMULA';

    const alertsHTML = [
      ...r.lowOil.map((f) => `<div class="alert-warn-row"><span>🧪 Esencia baja: ${esc(f.name)} (${num(f.oil_stock_ml)} ml)</span><span>Mín: ${num(f.oil_min_ml_alert)} ml</span></div>`),
      ...r.lowBottles.map((b) => `<div class="alert-warn-row"><span>🧴 Frascos bajos: ${esc(b.name)} (${num(b.stock_units)} u.)</span><span>Mín: ${num(b.min_stock_alert)} u.</span></div>`),
    ].join('') || '<p style="color:var(--ok); font-weight:700; font-size:12px; margin:0;">✓ Todo el inventario de esencias y frascos está por encima del mínimo.</p>';

    host.innerHTML = `
      <div class="print-header">
        <div>
          <strong style="font-size:18px; color:var(--brand-deep);">${esc(compName)}</strong>
          <div style="font-size:11px; color:var(--muted);">Reporte Comercial · ${esc(r.range.label)}</div>
        </div>
        <div style="text-align:right; font-size:11px; color:var(--muted);">
          Generado: ${new Date().toLocaleString('es-VE')}
        </div>
      </div>

      <div class="reports-toolbar">
        <div class="period-pills">
          <button type="button" class="period-btn ${state.period === 'week' ? 'is-active' : ''}" onclick="ADMIN.setPeriod('week')">Esta Semana</button>
          <button type="button" class="period-btn ${state.period === 'last_week' ? 'is-active' : ''}" onclick="ADMIN.setPeriod('last_week')">Semana Pasada</button>
          <button type="button" class="period-btn ${state.period === 'month' ? 'is-active' : ''}" onclick="ADMIN.setPeriod('month')">Este Mes</button>
          <button type="button" class="period-btn ${state.period === 'last_month' ? 'is-active' : ''}" onclick="ADMIN.setPeriod('last_month')">Mes Pasado</button>
          <button type="button" class="period-btn ${state.period === '30d' ? 'is-active' : ''}" onclick="ADMIN.setPeriod('30d')">Últimos 30 días</button>
        </div>

        <div class="date-range-inputs">
          <input type="date" id="repFromDate" value="${esc(state.dateFrom)}" aria-label="Desde" />
          <span>a</span>
          <input type="date" id="repToDate" value="${esc(state.dateTo)}" aria-label="Hasta" />
          <button type="button" class="btn-outline btn-sm" onclick="ADMIN.applyCustomDates()">Filtrar</button>
          <button type="button" class="btn-outline btn-sm" onclick="ADMIN.exportReportCSV()">⬇ CSV (Excel)</button>
          <button type="button" class="btn-primary btn-sm" onclick="window.print()">🖨️ Imprimir / PDF</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card is-accent">
          <div class="kpi-label">Ventas Brutas (${esc(r.range.label)})</div>
          <div class="kpi-value">${fmtUSD(r.grossSalesUSD)}</div>
          <div class="kpi-sub">${fmtBs(r.grossSalesUSD)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Pedidos Confirmados</div>
          <div class="kpi-value">${r.confirmedOrders.length}</div>
          <div class="kpi-sub">${r.pendingOrders.length} pendientes por confirmar</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Ticket Promedio</div>
          <div class="kpi-value">${fmtUSD(r.avgTicketUSD)}</div>
          <div class="kpi-sub">${r.totalBottles} frascos vendidos</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Costos + Gastos</div>
          <div class="kpi-value">${fmtUSD(r.totalCostUSD + r.totalExpensesUSD)}</div>
          <div class="kpi-sub">Costo: ${fmtUSD(r.totalCostUSD)} · Gastos: ${fmtUSD(r.totalExpensesUSD)}</div>
        </div>
        <div class="kpi-card is-accent">
          <div class="kpi-label">Utilidad Neta Real</div>
          <div class="kpi-value" style="color:${r.netProfitUSD >= 0 ? 'var(--ok)' : 'var(--danger)'};">${fmtUSD(r.netProfitUSD)}</div>
          <div class="kpi-sub">Margen neto: ${marginPct}%</div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="panel-card">
          <div class="panel-card-head"><h3 class="panel-card-title">Ventas por Categoría (Diseñador vs. Árabe)</h3></div>
          ${buildBarChartHTML(r.byCategory)}
        </div>
        <div class="panel-card">
          <div class="panel-card-head"><h3 class="panel-card-title">Ventas por Género (Caballero · Dama · Unisex)</h3></div>
          ${buildBarChartHTML(r.byGender)}
        </div>
        <div class="panel-card">
          <div class="panel-card-head"><h3 class="panel-card-title">Matriz Línea × Género</h3></div>
          ${buildBarChartHTML(r.byMatrix)}
        </div>
        <div class="panel-card">
          <div class="panel-card-head"><h3 class="panel-card-title">Ventas por Familia Olfativa</h3></div>
          ${buildBarChartHTML(r.byFamily)}
        </div>
      </div>

      <div class="charts-grid">
        <div class="panel-card">
          <div class="panel-card-head"><h3 class="panel-card-title">Top Fragancias Más Vendidas</h3></div>
          ${buildBarChartHTML(Object.fromEntries(Object.entries(r.byFragrance).sort((a, b) => b[1].qty - a[1].qty).slice(0, 8)))}
        </div>
        <div class="panel-card">
          <div class="panel-card-head"><h3 class="panel-card-title">Rendimiento de Formatos, Extras y Alertas</h3></div>
          <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:8px; margin-bottom:14px;">
            <div class="kpi-card" style="padding:10px;"><div class="kpi-label">Extrait / Essentiel</div><strong style="font-size:15px;">${r.extraitQty} / ${r.essentielQty}</strong></div>
            <div class="kpi-card" style="padding:10px;"><div class="kpi-label">Feromonas / Doble Fij.</div><strong style="font-size:15px;">${r.feroQty} / ${r.dfQty}</strong></div>
          </div>
          <div style="font-size:11px; color:var(--muted); margin-bottom:12px;">Pedidos originados en Test Olfativo: <strong>${r.testQty} frascos</strong></div>
          <h4 style="margin:0 0 8px 0; font-size:11px; text-transform:uppercase; color:var(--brand-deep);">Alertas de Inventario</h4>
          ${alertsHTML}
        </div>
      </div>
    `;
  }

  function exportReportCSV() {
    const r = computeReportData();
    const catLookup = Object.fromEntries(state.categories.map((c) => [c.id, c.name]));
    const orderMap = Object.fromEntries(r.confirmedOrders.map((o) => [o.id, o]));
    const rows = [
      ['Fecha', 'Pedido', 'Cliente', 'Canal', 'Metodo Pago', 'Fragancia', 'Categoria', 'Genero', 'Familia', 'Presentacion', 'Feromonas', 'Doble Fijacion', 'Cantidad', 'Total USD', 'Estado'],
    ];

    r.itemsInRange.forEach((it) => {
      const o = orderMap[it.order] || {};
      rows.push([
        (o.created || '').slice(0, 10),
        o.order_code || '',
        o.customer_name || '',
        o.sales_channel || '',
        o.payment_method || '',
        it.item_name_snapshot || '',
        catLookup[it.category] || '',
        it.gender_snapshot || '',
        it.family_snapshot || '',
        it.presentation || '',
        it.has_feromonas ? 'Si' : 'No',
        it.has_doble_fijacion ? 'Si' : 'No',
        it.qty || 1,
        num(it.line_total_usd).toFixed(2),
        o.status || '',
      ]);
    });

    const csv = '\uFEFF' + rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `reporte-la-formula-${state.period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast('Reporte CSV descargado');
  }

  // ---------------------------------------------------------------------------
  // 2. PEDIDOS Y DESCUENTO AUTOMÁTICO DE INVENTARIO
  // ---------------------------------------------------------------------------
  function renderOrdersTab(host) {
    const filtered = state.orderFilter === 'all'
      ? state.orders
      : state.orders.filter((o) => o.status === state.orderFilter);

    const rowsHTML = filtered.map((o) => {
      const its = state.orderItems.filter((it) => it.order === o.id);
      const canConfirm = !o.stock_deducted && o.status !== 'cancelado';
      return `
        <tr>
          <td><strong>${esc(o.order_code)}</strong><br/><small style="color:var(--muted);">${esc((o.created || '').slice(0, 16))}</small></td>
          <td>${esc(o.customer_name || 'Cliente')}<br/><small style="color:var(--muted);">${esc(o.sales_channel || '')}${o.referral_code ? ` · Ref: ${esc(o.referral_code)}` : ''}</small></td>
          <td style="max-width:260px;">${esc(o.items_summary || `${its.length} ítem(s)`)}</td>
          <td><strong>${fmtUSD(o.total_usd)}</strong><br/><small style="color:var(--muted);">${fmtBs(o.total_usd)}</small></td>
          <td><span class="status-pill status-${esc(o.status || 'nuevo')}">${esc(o.status || 'nuevo')}</span>${o.stock_deducted ? '<br/><small style="color:var(--ok);">Stock descontado</small>' : ''}</td>
          <td>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${canConfirm ? `<button type="button" class="btn-ok" onclick="ADMIN.confirmOrderAndDeductStock('${esc(o.id)}')">✓ Confirmar Pago</button>` : ''}
              <button type="button" class="btn-outline btn-sm" onclick="ADMIN.openOrderEditModal('${esc(o.id)}')">Gestionar</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    host.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-head">
          <div class="period-pills">
            ${['all', 'nuevo', 'confirmado', 'pagado', 'entregado', 'cancelado'].map((st) => `
              <button type="button" class="period-btn ${state.orderFilter === st ? 'is-active' : ''}" onclick="ADMIN.setOrderFilter('${st}')">${st === 'all' ? 'Todos' : st}</button>
            `).join('')}
          </div>
          <button type="button" class="btn-primary btn-sm" onclick="ADMIN.openManualSaleModal()">+ Venta Manual</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Pedido</th><th>Cliente / Canal</th><th>Detalle</th><th>Total</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>${rowsHTML || '<tr><td colspan="6" style="text-align:center; color:var(--muted); padding:24px;">Sin pedidos en este estado.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function setOrderFilter(st) {
    state.orderFilter = st;
    renderActiveTab();
  }

  async function confirmOrderAndDeductStock(orderId) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    if (!confirm(`¿Confirmar pago del pedido ${o.order_code} y descontar automáticamente esencias y frascos del inventario?`)) return;

    try {
      const items = state.orderItems.filter((it) => it.order === o.id);
      let totalCost = 0;

      for (const it of items) {
        const qty = num(it.qty) || 1;
        const unitCost = estimateUnitCost(it.presentation, it.has_feromonas, it.has_doble_fijacion);
        const lineCost = Number((unitCost * qty).toFixed(2));
        const lineProfit = Number((num(it.line_total_usd) - lineCost).toFixed(2));
        totalCost += lineCost;

        await pbUpdate('order_items', it.id, { unit_cost_usd: unitCost, line_profit_usd: lineProfit });

        // Descontar esencia en ml
        const frag = state.fragrances.find((f) => f.id === it.fragrance);
        const sz = state.sizes.find((s) => s.id === it.size) || state.sizes.find((s) => s.is_default);
        const mlPerBottle = it.presentation === 'essentiel'
          ? (sz && num(sz.essentiel_oil_ml) > 0 ? num(sz.essentiel_oil_ml) : 3.6)
          : (sz && num(sz.extrait_oil_ml) > 0 ? num(sz.extrait_oil_ml) : 6.0);
        const totalMlUsed = Number((mlPerBottle * qty).toFixed(2));

        if (frag) {
          const newStock = Math.max(0, Number((num(frag.oil_stock_ml) - totalMlUsed).toFixed(2)));
          await pbUpdate('fragrances', frag.id, { oil_stock_ml: newStock });
          await pbCreate('stock_movements', {
            item_type: 'esencia_ml',
            movement_type: 'venta',
            fragrance: frag.id,
            order: o.id,
            quantity_delta: -totalMlUsed,
            unit_label: 'ml',
            note: `Venta ${o.order_code} (${qty}x ${it.presentation})`,
          });
        }

        // Descontar frasco
        const bottle = state.bottles.find((b) => b.id === it.bottle);
        if (bottle) {
          const newBStock = Math.max(0, Math.round(num(bottle.stock_units) - qty));
          await pbUpdate('bottles', bottle.id, { stock_units: newBStock });
          await pbCreate('stock_movements', {
            item_type: 'frasco',
            movement_type: 'venta',
            bottle: bottle.id,
            order: o.id,
            quantity_delta: -qty,
            unit_label: 'unid',
            note: `Venta ${o.order_code}`,
          });
        }
      }

      const grossProfit = Number((num(o.total_usd) - totalCost).toFixed(2));
      await pbUpdate('orders', o.id, {
        status: 'pagado',
        stock_deducted: true,
        total_cost_usd: Number(totalCost.toFixed(2)),
        gross_profit_usd: grossProfit,
        paid_at: new Date().toISOString(),
      });

      toast(`Pedido ${o.order_code} confirmado y stock descontado`);
      await reloadAll();
    } catch (err) {
      alert('Error al confirmar pedido: ' + err.message);
    }
  }

  function openOrderEditModal(orderId) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    const items = state.orderItems.filter((it) => it.order === o.id);
    openModal(`Gestionar Pedido ${o.order_code}`, `
      <form onsubmit="ADMIN.saveOrderEdit(event, '${esc(o.id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-2">
          <div class="form-group">
            <label>Estado</label>
            <select id="edOrdStatus">
              ${['nuevo', 'confirmado', 'pagado', 'en_preparacion', 'entregado', 'cancelado'].map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Método de Pago</label>
            <select id="edOrdPay">
              ${['por_definir', 'pago_movil', 'efectivo_usd', 'zinli', 'binance', 'transferencia', 'mixto'].map((m) => `<option value="${m}" ${o.payment_method === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Teléfono WhatsApp</label><input id="edOrdPhone" value="${esc(o.customer_phone || '')}" /></div>
          <div class="form-group"><label>Zona de Entrega</label><input id="edOrdZone" value="${esc(o.delivery_zone || '')}" /></div>
        </div>
        <div class="form-group"><label>Notas internas</label><textarea id="edOrdNotes" rows="2">${esc(o.notes || '')}</textarea></div>
        <div style="background:var(--bg); padding:12px; border-radius:10px;">
          <strong style="font-size:11px; text-transform:uppercase; color:var(--brand-deep);">Ítems del pedido (${items.length})</strong>
          <ul style="margin:8px 0 0 0; padding-left:16px; font-size:11.5px;">
            ${items.map((it) => `<li>${it.qty}x ${esc(it.item_name_snapshot)} (${esc(it.presentation)} · ${esc(it.gender_snapshot)}) — ${fmtUSD(it.line_total_usd)}</li>`).join('') || `<li>${esc(o.items_summary)}</li>`}
          </ul>
        </div>
        <div style="display:flex; justify-content:space-between; gap:10px;">
          <button type="button" class="btn-danger" onclick="ADMIN.deleteOrder('${esc(o.id)}')">Eliminar pedido</button>
          <button type="submit" class="btn-primary">Guardar cambios</button>
        </div>
      </form>
    `);
  }

  async function saveOrderEdit(ev, id) {
    ev.preventDefault();
    try {
      await pbUpdate('orders', id, {
        status: document.getElementById('edOrdStatus').value,
        payment_method: document.getElementById('edOrdPay').value,
        customer_phone: document.getElementById('edOrdPhone').value.trim(),
        delivery_zone: document.getElementById('edOrdZone').value.trim(),
        notes: document.getElementById('edOrdNotes').value.trim(),
      });
      closeModal();
      toast('Pedido actualizado');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  async function deleteOrder(id) {
    if (!confirm('¿Eliminar definitivamente este pedido y sus ítems?')) return;
    await pbDelete('orders', id);
    closeModal();
    toast('Pedido eliminado');
    await reloadAll();
  }

  function openManualSaleModal() {
    const fragOpts = state.fragrances.map((f) => `<option value="${esc(f.id)}">${esc(f.code ? `[${f.code}] ` : '')}${esc(f.name)} (${esc(f.gender)})</option>`).join('');
    const sizeOpts = state.sizes.map((s) => `<option value="${esc(s.id)}" ${s.is_default ? 'selected' : ''}>${esc(s.label)}</option>`).join('');
    const botOpts = state.bottles.map((b) => `<option value="${esc(b.id)}" ${b.is_default ? 'selected' : ''}>${esc(b.name)}</option>`).join('');

    openModal('Registrar Venta Manual', `
      <form onsubmit="ADMIN.saveManualSale(event)" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-2">
          <div class="form-group"><label>Cliente</label><input id="msCust" required placeholder="Nombre del cliente" /></div>
          <div class="form-group"><label>Canal</label>
            <select id="msChannel"><option value="instagram">Instagram</option><option value="directo">Directo / Personal</option><option value="web_whatsapp">WhatsApp</option><option value="referido">Referido</option></select>
          </div>
        </div>
        <div class="form-group"><label>Fragancia</label><select id="msFrag" required>${fragOpts}</select></div>
        <div class="form-grid-3">
          <div class="form-group"><label>Presentación</label><select id="msPres"><option value="extrait">Extrait</option><option value="essentiel">Essentiel</option></select></div>
          <div class="form-group"><label>Tamaño</label><select id="msSize">${sizeOpts}</select></div>
          <div class="form-group"><label>Frasco</label><select id="msBottle">${botOpts}</select></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Cantidad</label><input id="msQty" type="number" min="1" value="1" required /></div>
          <div class="form-group"><label>Total Cobrado (USD)</label><input id="msTotal" type="number" step="0.01" min="0" value="15" required /></div>
          <div class="form-group"><label>Método Pago</label><select id="msPay"><option value="pago_movil">Pago Móvil</option><option value="efectivo_usd">Efectivo USD</option><option value="zinli">Zinli</option><option value="binance">Binance</option></select></div>
        </div>
        <div class="form-check-row">
          <label><input type="checkbox" id="msFero" /> + Feromonas</label>
          <label><input type="checkbox" id="msDf" /> + Doble Fijación</label>
        </div>
        <button type="submit" class="btn-primary">Guardar Venta</button>
      </form>
    `);
  }

  async function saveManualSale(ev) {
    ev.preventDefault();
    try {
      const frag = state.fragrances.find((f) => f.id === document.getElementById('msFrag').value);
      const fam = state.families.find((x) => x.id === (frag ? frag.primary_family : ''));
      const qty = Math.max(1, parseInt(document.getElementById('msQty').value, 10) || 1);
      const totalUSD = num(document.getElementById('msTotal').value);
      const rate = state.settings ? num(state.settings.bcv_rate) : 0;
      const pres = document.getElementById('msPres').value;
      const fero = document.getElementById('msFero').checked;
      const df = document.getElementById('msDf').checked;
      const code = 'PLF-' + Math.random().toString(36).substring(2, 6).toUpperCase();

      const ord = await pbCreate('orders', {
        order_code: code,
        customer_name: document.getElementById('msCust').value.trim(),
        sales_channel: document.getElementById('msChannel').value,
        payment_method: document.getElementById('msPay').value,
        currency_selected: 'USD',
        bcv_rate_snapshot: rate,
        subtotal_usd: totalUSD,
        total_usd: totalUSD,
        total_ves: Number((totalUSD * rate).toFixed(2)),
        items_summary: `${qty}x ${frag ? frag.name : 'Fragancia'} (${pres})`,
        status: 'nuevo',
        stock_deducted: false,
      });

      await pbCreate('order_items', {
        order: ord.id,
        fragrance: frag ? frag.id : '',
        category: frag ? frag.category : '',
        gender_snapshot: frag ? frag.gender : 'Unisex',
        family_snapshot: fam ? fam.singular : '',
        size: document.getElementById('msSize').value || '',
        bottle: document.getElementById('msBottle').value || '',
        presentation: pres,
        has_feromonas: fero,
        has_doble_fijacion: df,
        is_combo_extras: fero && df,
        qty,
        unit_price_usd: Number((totalUSD / qty).toFixed(2)),
        line_total_usd: totalUSD,
        item_name_snapshot: frag ? `${frag.code ? `[${frag.code}] ` : ''}${frag.name}` : 'Fragancia',
      });

      closeModal();
      toast(`Venta ${code} creada. Pulsa "Confirmar Pago" para descontar stock.`);
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  // ---------------------------------------------------------------------------
  // 3. FRAGANCIAS CRUD (CON CATEGORÍA, GÉNERO, FAMILIA Y STOCK EN ML)
  // ---------------------------------------------------------------------------
  function renderFragrancesTab(host) {
    const catMap = Object.fromEntries(state.categories.map((c) => [c.id, c.name]));
    const famMap = Object.fromEntries(state.families.map((f) => [f.id, f.singular || f.name]));
    const q = state.fragSearch.toLowerCase();

    const list = state.fragrances.filter((f) => {
      if (state.fragCatFilter !== 'all' && f.category !== state.fragCatFilter) return false;
      if (state.fragGenFilter !== 'all' && f.gender !== state.fragGenFilter) return false;
      if (q && !`${f.name} ${f.code} ${f.inspired_by}`.toLowerCase().includes(q)) return false;
      return true;
    });

    host.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-head">
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <input type="text" placeholder="Buscar nombre o código..." value="${esc(state.fragSearch)}" oninput="ADMIN.setFragFilter('search', this.value)" style="height:34px; padding:0 10px; border:1px solid var(--border); border-radius:8px; font-size:12px;" />
            <select onchange="ADMIN.setFragFilter('cat', this.value)" style="height:34px; padding:0 10px; border:1px solid var(--border); border-radius:8px; font-size:12px;">
              <option value="all">Todas las líneas</option>
              ${state.categories.map((c) => `<option value="${esc(c.id)}" ${state.fragCatFilter === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
            <select onchange="ADMIN.setFragFilter('gen', this.value)" style="height:34px; padding:0 10px; border:1px solid var(--border); border-radius:8px; font-size:12px;">
              <option value="all">Todos los géneros</option>
              ${['Caballero', 'Dama', 'Unisex'].map((g) => `<option value="${g}" ${state.fragGenFilter === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="btn-primary btn-sm" onclick="ADMIN.openFragranceModal()">+ Nueva Fragancia</button>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Código / Nombre</th><th>Línea</th><th>Género</th><th>Familia</th><th>Esencia (ml)</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              ${list.map((f) => {
                const isLow = num(f.oil_min_ml_alert) > 0 && num(f.oil_stock_ml) <= num(f.oil_min_ml_alert);
                return `
                  <tr>
                    <td><strong>${esc(f.code ? `${f.code} · ` : '')}${esc(f.name)}</strong><br/><small style="color:var(--muted);">${esc(f.inspired_by || '')}</small></td>
                    <td><span class="pill-info">${esc(catMap[f.category] || 'Sin línea')}</span></td>
                    <td>${esc(f.gender)}</td>
                    <td>${esc(famMap[f.primary_family] || '--')}</td>
                    <td><strong style="color:${isLow ? 'var(--danger)' : 'var(--text)'};">${num(f.oil_stock_ml)} ml</strong>${isLow ? ' ⚠️' : ''}</td>
                    <td><span class="status-pill ${f.active ? 'status-pagado' : 'status-cancelado'}">${f.active ? 'Activo' : 'Oculto'}</span></td>
                    <td>
                      <button type="button" class="btn-outline btn-sm" onclick="ADMIN.openFragranceModal('${esc(f.id)}')">Editar</button>
                    </td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--muted);">Sin fragancias.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function setFragFilter(type, val) {
    if (type === 'search') state.fragSearch = val;
    if (type === 'cat') state.fragCatFilter = val;
    if (type === 'gen') state.fragGenFilter = val;
    renderActiveTab();
  }

  function openFragranceModal(id = '') {
    const f = id ? state.fragrances.find((x) => x.id === id) : null;
    const notesStr = f && Array.isArray(f.notes_list) ? f.notes_list.join(', ') : (f?.short_notes || '');
    const occs = f && Array.isArray(f.occasions) ? f.occasions : ['diario'];

    openModal(f ? `Editar: ${f.name}` : 'Nueva Fragancia', `
      <form onsubmit="ADMIN.saveFragrance(event, '${esc(id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-3">
          <div class="form-group"><label>Código</label><input id="fCode" value="${esc(f?.code || '')}" placeholder="Ej. CA001" /></div>
          <div class="form-group"><label>Nombre *</label><input id="fName" required value="${esc(f?.name || '')}" /></div>
          <div class="form-group"><label>Slug *</label><input id="fSlug" required value="${esc(f?.slug || '')}" placeholder="club-de-nuit" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Categoría (Línea)</label>
            <select id="fCat"><option value="">-- Seleccionar --</option>${state.categories.map((c) => `<option value="${esc(c.id)}" ${f?.category === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>Género *</label>
            <select id="fGen" required>${['Caballero', 'Dama', 'Unisex'].map((g) => `<option value="${g}" ${(f?.gender || 'Caballero') === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>Familia Principal</label>
            <select id="fFam1"><option value="">-- Seleccionar --</option>${state.families.map((fm) => `<option value="${esc(fm.id)}" ${f?.primary_family === fm.id ? 'selected' : ''}>${esc(fm.name)}</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Tendencia / Inspiración</label><input id="fInsp" value="${esc(f?.inspired_by || '')}" placeholder="Ej. Dior Sauvage" /></div>
          <div class="form-group"><label>Notas (separadas por coma)</label><input id="fNotes" value="${esc(notesStr)}" placeholder="Bergamota, Vainilla, Cedro" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Stock Esencia (ml)</label><input id="fOil" type="number" step="0.5" value="${num(f?.oil_stock_ml ?? 100)}" /></div>
          <div class="form-group"><label>Alerta Mínimo (ml)</label><input id="fMin" type="number" step="0.5" value="${num(f?.oil_min_ml_alert ?? 30)}" /></div>
          <div class="form-group"><label>Fijación (1 a 5)</label><input id="fFix" type="number" min="1" max="5" value="${num(f?.fixation_score ?? 5)}" /></div>
        </div>
        <div class="form-group"><label>Descripción / Razón para el Test</label><textarea id="fDesc" rows="2">${esc(f?.description || f?.quiz_reason || '')}</textarea></div>
        <div class="form-group"><label>Foto del frasco (opcional)</label><input id="fImg" type="file" accept="image/*" /></div>
        <div class="form-check-row">
          <label><input type="checkbox" id="fOccDiario" ${occs.includes('diario') ? 'checked' : ''} /> Día</label>
          <label><input type="checkbox" id="fOccTrabajo" ${occs.includes('trabajo') ? 'checked' : ''} /> Trabajo</label>
          <label><input type="checkbox" id="fOccNoche" ${occs.includes('noche') ? 'checked' : ''} /> Noche</label>
          <label><input type="checkbox" id="fOccEventos" ${occs.includes('eventos') ? 'checked' : ''} /> Eventos</label>
        </div>
        <div class="form-check-row">
          <label><input type="checkbox" id="fActive" ${f ? (f.active ? 'checked' : '') : 'checked'} /> Visible en tienda</label>
          <label><input type="checkbox" id="fFeat" ${f?.is_featured ? 'checked' : ''} /> Destacada</label>
          <label><input type="checkbox" id="fBest" ${f?.is_bestseller ? 'checked' : ''} /> Más vendida</label>
        </div>
        <div style="display:flex; justify-content:space-between; gap:10px;">
          ${f ? `<button type="button" class="btn-danger" onclick="ADMIN.deleteRecord('fragrances','${esc(f.id)}')">Eliminar</button>` : '<span></span>'}
          <button type="submit" class="btn-primary">Guardar Fragancia</button>
        </div>
      </form>
    `);
  }

  async function saveFragrance(ev, id) {
    ev.preventDefault();
    try {
      const fd = new FormData();
      const name = document.getElementById('fName').value.trim();
      const slug = document.getElementById('fSlug').value.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const notesArr = document.getElementById('fNotes').value.split(',').map((s) => s.trim()).filter(Boolean);
      const occs = [];
      if (document.getElementById('fOccDiario').checked) occs.push('diario');
      if (document.getElementById('fOccTrabajo').checked) occs.push('trabajo');
      if (document.getElementById('fOccNoche').checked) occs.push('noche');
      if (document.getElementById('fOccEventos').checked) occs.push('eventos');

      fd.append('code', document.getElementById('fCode').value.trim().toUpperCase());
      fd.append('name', name);
      fd.append('slug', slug);
      fd.append('category', document.getElementById('fCat').value);
      fd.append('gender', document.getElementById('fGen').value);
      fd.append('primary_family', document.getElementById('fFam1').value);
      fd.append('inspired_by', document.getElementById('fInsp').value.trim());
      fd.append('notes_list', JSON.stringify(notesArr));
      fd.append('short_notes', notesArr.slice(0, 4).join(' · '));
      fd.append('oil_stock_ml', String(num(document.getElementById('fOil').value)));
      fd.append('oil_min_ml_alert', String(num(document.getElementById('fMin').value)));
      fd.append('fixation_score', String(num(document.getElementById('fFix').value) || 5));
      fd.append('sillage_score', '4');
      fd.append('intensity', 'alta');
      fd.append('description', document.getElementById('fDesc').value.trim());
      fd.append('quiz_reason', document.getElementById('fDesc').value.trim());
      fd.append('active', document.getElementById('fActive').checked ? 'true' : 'false');
      fd.append('is_featured', document.getElementById('fFeat').checked ? 'true' : 'false');
      fd.append('is_bestseller', document.getElementById('fBest').checked ? 'true' : 'false');
      occs.forEach((o) => fd.append('occasions', o));

      const imgFile = document.getElementById('fImg').files[0];
      if (imgFile) fd.append('image', imgFile);

      if (id) await pbUpdate('fragrances', id, fd);
      else await pbCreate('fragrances', fd);

      closeModal();
      toast('Fragancia guardada');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  // ---------------------------------------------------------------------------
  // 4. CATEGORÍAS Y FAMILIAS OLFATIVAS
  // ---------------------------------------------------------------------------
  function renderTaxonomyTab(host) {
    host.innerHTML = `
      <div class="charts-grid">
        <div class="panel-card">
          <div class="panel-card-head">
            <h3 class="panel-card-title">Categorías / Líneas (Diseñador, Árabe...)</h3>
            <button type="button" class="btn-primary btn-sm" onclick="ADMIN.openCategoryModal()">+ Categoría</button>
          </div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Nombre</th><th>Slug</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              ${state.categories.map((c) => `
                <tr>
                  <td><strong>${esc(c.name)}</strong></td>
                  <td><code>${esc(c.slug)}</code></td>
                  <td><span class="status-pill ${c.active ? 'status-pagado' : 'status-cancelado'}">${c.active ? 'Activa' : 'Oculta'}</span></td>
                  <td><button type="button" class="btn-outline btn-sm" onclick="ADMIN.openCategoryModal('${esc(c.id)}')">Editar</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>

        <div class="panel-card">
          <div class="panel-card-head">
            <h3 class="panel-card-title">Familias Olfativas</h3>
            <button type="button" class="btn-primary btn-sm" onclick="ADMIN.openFamilyModal()">+ Familia</button>
          </div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Nombre</th><th>Ícono</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              ${state.families.map((f) => `
                <tr>
                  <td><strong>${esc(f.name)}</strong></td>
                  <td>${esc(f.icon_key || f.slug)}</td>
                  <td><span class="status-pill ${f.active ? 'status-pagado' : 'status-cancelado'}">${f.active ? 'Activa' : 'Oculta'}</span></td>
                  <td><button type="button" class="btn-outline btn-sm" onclick="ADMIN.openFamilyModal('${esc(f.id)}')">Editar</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>
      </div>
    `;
  }

  function openCategoryModal(id = '') {
    const c = id ? state.categories.find((x) => x.id === id) : null;
    openModal(c ? `Editar Categoría` : 'Nueva Categoría', `
      <form onsubmit="ADMIN.saveSimple(event,'categories','${esc(id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-2">
          <div class="form-group"><label>Nombre *</label><input name="name" required value="${esc(c?.name || '')}" placeholder="Ej. Nicho" /></div>
          <div class="form-group"><label>Slug *</label><input name="slug" required value="${esc(c?.slug || '')}" placeholder="nicho" /></div>
        </div>
        <div class="form-group"><label>Descripción</label><input name="description" value="${esc(c?.description || '')}" /></div>
        <div class="form-grid-2">
          <div class="form-group"><label>Color Badge</label><input type="color" name="badge_hex" value="${esc(c?.badge_hex || '#00485C')}" /></div>
          <div class="form-group"><label>Orden</label><input type="number" name="sort_order" value="${num(c?.sort_order ?? 10)}" /></div>
        </div>
        <div class="form-check-row"><label><input type="checkbox" name="active" ${c ? (c.active ? 'checked' : '') : 'checked'} /> Activa</label></div>
        <div style="display:flex; justify-content:space-between;">
          ${c ? `<button type="button" class="btn-danger" onclick="ADMIN.deleteRecord('categories','${esc(c.id)}')">Eliminar</button>` : '<span></span>'}
          <button type="submit" class="btn-primary">Guardar</button>
        </div>
      </form>
    `);
  }

  function openFamilyModal(id = '') {
    const f = id ? state.families.find((x) => x.id === id) : null;
    openModal(f ? 'Editar Familia Olfativa' : 'Nueva Familia Olfativa', `
      <form onsubmit="ADMIN.saveSimple(event,'olfactory_families','${esc(id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-3">
          <div class="form-group"><label>Nombre Plural *</label><input name="name" required value="${esc(f?.name || '')}" /></div>
          <div class="form-group"><label>Singular</label><input name="singular" value="${esc(f?.singular || '')}" /></div>
          <div class="form-group"><label>Slug *</label><input name="slug" required value="${esc(f?.slug || '')}" /></div>
        </div>
        <div class="form-group"><label>Descripción</label><input name="description" value="${esc(f?.description || '')}" /></div>
        <div class="form-grid-2">
          <div class="form-group"><label>Ícono base</label>
            <select name="icon_key">${['dulce', 'citrico', 'amaderado', 'floral', 'fresco'].map((k) => `<option value="${k}" ${f?.icon_key === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>Orden</label><input type="number" name="sort_order" value="${num(f?.sort_order ?? 10)}" /></div>
        </div>
        <div class="form-check-row"><label><input type="checkbox" name="active" ${f ? (f.active ? 'checked' : '') : 'checked'} /> Activa</label></div>
        <div style="display:flex; justify-content:space-between;">
          ${f ? `<button type="button" class="btn-danger" onclick="ADMIN.deleteRecord('olfactory_families','${esc(f.id)}')">Eliminar</button>` : '<span></span>'}
          <button type="submit" class="btn-primary">Guardar</button>
        </div>
      </form>
    `);
  }

  // ---------------------------------------------------------------------------
  // 5. TAMAÑOS, FRASCOS Y EXTRAS
  // ---------------------------------------------------------------------------
  function renderCatalogOptsTab(host) {
    host.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-head"><h3 class="panel-card-title">Tamaños y Precios de Venta</h3></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Tamaño</th><th>Extrait USD</th><th>Essentiel USD</th><th>Esencia (Ex/Es)</th><th>Disponible</th><th></th></tr></thead>
          <tbody>
            ${state.sizes.map((s) => `
              <tr>
                <td><strong>${esc(s.label)}</strong> ${s.is_default ? '<span class="pill-info">Default</span>' : ''}</td>
                <td>${fmtUSD(s.extrait_price)}</td>
                <td>${fmtUSD(s.essentiel_price)}</td>
                <td>${num(s.extrait_oil_ml)} ml / ${num(s.essentiel_oil_ml)} ml</td>
                <td><span class="status-pill ${s.available ? 'status-pagado' : 'status-cancelado'}">${s.available ? 'Sí' : 'Pronto'}</span></td>
                <td><button type="button" class="btn-outline btn-sm" onclick="ADMIN.openSizeModal('${esc(s.id)}')">Editar</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>
      </div>

      <div class="charts-grid">
        <div class="panel-card">
          <div class="panel-card-head">
            <h3 class="panel-card-title">Frascos y Stock</h3>
            <button type="button" class="btn-primary btn-sm" onclick="ADMIN.openBottleModal()">+ Frasco</button>
          </div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Frasco</th><th>Stock</th><th>Extra</th><th></th></tr></thead>
            <tbody>
              ${state.bottles.map((b) => `
                <tr>
                  <td><strong>${esc(b.name)}</strong><br/><small style="color:var(--muted);">${esc(b.label_style || '')}</small></td>
                  <td><strong>${num(b.stock_units)}</strong> u.</td>
                  <td>+${fmtUSD(b.extra_price)}</td>
                  <td><button type="button" class="btn-outline btn-sm" onclick="ADMIN.openBottleModal('${esc(b.id)}')">Editar</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>

        <div class="panel-card">
          <div class="panel-card-head"><h3 class="panel-card-title">Extras / Aditivos</h3></div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Nombre</th><th>Precio</th><th></th></tr></thead>
            <tbody>
              ${state.addons.map((a) => `
                <tr>
                  <td><strong>${esc(a.name)}</strong></td>
                  <td>+${fmtUSD(a.price_usd)}</td>
                  <td><button type="button" class="btn-outline btn-sm" onclick="ADMIN.openAddonModal('${esc(a.id)}')">Editar</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>
      </div>
    `;
  }

  function openSizeModal(id) {
    const s = state.sizes.find((x) => x.id === id);
    if (!s) return;
    openModal(`Editar Tamaño ${s.label}`, `
      <form onsubmit="ADMIN.saveSimple(event,'sizes','${esc(id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-2">
          <div class="form-group"><label>Precio Extrait (USD)</label><input type="number" step="0.01" name="extrait_price" value="${num(s.extrait_price)}" /></div>
          <div class="form-group"><label>Precio Essentiel (USD)</label><input type="number" step="0.01" name="essentiel_price" value="${num(s.essentiel_price)}" /></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Consumo Esencia Extrait (ml)</label><input type="number" step="0.1" name="extrait_oil_ml" value="${num(s.extrait_oil_ml)}" /></div>
          <div class="form-group"><label>Consumo Esencia Essentiel (ml)</label><input type="number" step="0.1" name="essentiel_oil_ml" value="${num(s.essentiel_oil_ml)}" /></div>
        </div>
        <div class="form-check-row">
          <label><input type="checkbox" name="available" ${s.available ? 'checked' : ''} /> Disponible en tienda</label>
          <label><input type="checkbox" name="is_default" ${s.is_default ? 'checked' : ''} /> Por defecto</label>
        </div>
        <button type="submit" class="btn-primary">Guardar Cambios</button>
      </form>
    `);
  }

  function openBottleModal(id = '') {
    const b = id ? state.bottles.find((x) => x.id === id) : null;
    openModal(b ? `Editar Frasco ${b.name}` : 'Nuevo Frasco', `
      <form onsubmit="ADMIN.saveSimple(event,'bottles','${esc(id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-2">
          <div class="form-group"><label>Nombre *</label><input name="name" required value="${esc(b?.name || '')}" /></div>
          <div class="form-group"><label>Slug *</label><input name="slug" required value="${esc(b?.slug || '')}" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Color Tapa</label><input type="color" name="color_hex" value="${esc(b?.color_hex || '#1C2026')}" /></div>
          <div class="form-group"><label>Stock Actual</label><input type="number" name="stock_units" value="${num(b?.stock_units ?? 20)}" /></div>
          <div class="form-group"><label>Alerta Mínimo</label><input type="number" name="min_stock_alert" value="${num(b?.min_stock_alert ?? 5)}" /></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Línea de Etiqueta</label><input name="label_style" value="${esc(b?.label_style || '')}" placeholder="Ej. Árabe Caballero" /></div>
          <div class="form-group"><label>Recargo Extra (USD)</label><input type="number" step="0.01" name="extra_price" value="${num(b?.extra_price ?? 0)}" /></div>
        </div>
        <div class="form-check-row">
          <label><input type="checkbox" name="available" ${b ? (b.available ? 'checked' : '') : 'checked'} /> Disponible</label>
          <label><input type="checkbox" name="is_default" ${b?.is_default ? 'checked' : ''} /> Por defecto</label>
        </div>
        <button type="submit" class="btn-primary">Guardar Frasco</button>
      </form>
    `);
  }

  function openAddonModal(id) {
    const a = state.addons.find((x) => x.id === id);
    if (!a) return;
    openModal(`Editar Extra ${a.name}`, `
      <form onsubmit="ADMIN.saveSimple(event,'addons','${esc(id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-group"><label>Nombre</label><input name="name" required value="${esc(a.name)}" /></div>
        <div class="form-group"><label>Descripción</label><input name="description" value="${esc(a.description || '')}" /></div>
        <div class="form-group"><label>Precio (USD)</label><input type="number" step="0.01" name="price_usd" value="${num(a.price_usd)}" /></div>
        <div class="form-check-row"><label><input type="checkbox" name="active" ${a.active ? 'checked' : ''} /> Activo</label></div>
        <button type="submit" class="btn-primary">Guardar</button>
      </form>
    `);
  }

  // ---------------------------------------------------------------------------
  // 6. INVENTARIO (KARDEX), COSTOS Y GASTOS OPERATIVOS
  // ---------------------------------------------------------------------------
  function renderInventoryTab(host) {
    const fragMap = Object.fromEntries(state.fragrances.map((f) => [f.id, f.name]));
    const botMap = Object.fromEntries(state.bottles.map((b) => [b.id, b.name]));

    host.innerHTML = `
      <div class="charts-grid">
        <div class="panel-card">
          <div class="panel-card-head">
            <h3 class="panel-card-title">Movimientos de Inventario (Kardex)</h3>
            <button type="button" class="btn-primary btn-sm" onclick="ADMIN.openMovementModal()">+ Movimiento</button>
          </div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Fecha</th><th>Tipo</th><th>Ítem</th><th>Delta</th><th>Nota</th></tr></thead>
            <tbody>
              ${state.movements.slice(0, 20).map((m) => `
                <tr>
                  <td><small>${esc((m.created || '').slice(0, 10))}</small></td>
                  <td><span class="pill-info">${esc(m.movement_type)}</span></td>
                  <td>${esc(fragMap[m.fragrance] || botMap[m.bottle] || m.item_type)}</td>
                  <td style="font-weight:700; color:${num(m.quantity_delta) >= 0 ? 'var(--ok)' : 'var(--danger)'};">${num(m.quantity_delta) >= 0 ? '+' : ''}${num(m.quantity_delta)} ${esc(m.unit_label || '')}</td>
                  <td><small>${esc(m.note || '')}</small></td>
                </tr>
              `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--muted); padding:18px;">Sin movimientos aún.</td></tr>'}
            </tbody>
          </table></div>
        </div>

        <div class="panel-card">
          <div class="panel-card-head">
            <h3 class="panel-card-title">Gastos Operativos</h3>
            <button type="button" class="btn-primary btn-sm" onclick="ADMIN.openExpenseModal()">+ Registrar Gasto</button>
          </div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Monto USD</th></tr></thead>
            <tbody>
              ${state.expenses.slice(0, 20).map((e) => `
                <tr>
                  <td><small>${esc((e.expense_date || e.created || '').slice(0, 10))}</small></td>
                  <td><span class="pill-info">${esc(e.category)}</span></td>
                  <td>${esc(e.description)}</td>
                  <td><strong>${fmtUSD(e.amount_usd)}</strong></td>
                </tr>
              `).join('') || '<tr><td colspan="4" style="text-align:center; color:var(--muted); padding:18px;">Sin gastos registrados.</td></tr>'}
            </tbody>
          </table></div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-card-head"><h3 class="panel-card-title">Tabla de Costos Unitarios (Privada · para cálculo de Utilidad Neta)</h3></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Concepto</th><th>Tipo</th><th>Presentación</th><th>Costo Unitario</th><th></th></tr></thead>
          <tbody>
            ${state.costs.map((c) => `
              <tr>
                <td><strong>${esc(c.label)}</strong></td>
                <td>${esc(c.item_type)}</td>
                <td>${esc(c.presentation || 'general')}</td>
                <td><strong>${fmtUSD(c.unit_cost_usd)}</strong></td>
                <td><button type="button" class="btn-outline btn-sm" onclick="ADMIN.openCostModal('${esc(c.id)}')">Editar</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>
      </div>
    `;
  }

  function openMovementModal() {
    openModal('Registrar Movimiento de Stock', `
      <form onsubmit="ADMIN.saveMovement(event)" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-2">
          <div class="form-group"><label>Ítem</label><select id="mvType"><option value="esencia_ml">Esencia (ml)</option><option value="frasco">Frasco (unidades)</option></select></div>
          <div class="form-group"><label>Motivo</label><select id="mvReason"><option value="compra">Compra / Reposición (+)</option><option value="muestra">Probador / Muestra (-)</option><option value="merma">Merma / Derrame (-)</option><option value="ajuste">Ajuste manual</option></select></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Fragancia (si es esencia)</label><select id="mvFrag"><option value="">-- Ninguna --</option>${state.fragrances.map((f) => `<option value="${esc(f.id)}">${esc(f.name)} (${num(f.oil_stock_ml)} ml)</option>`).join('')}</select></div>
          <div class="form-group"><label>Frasco (si es frasco)</label><select id="mvBot"><option value="">-- Ninguno --</option>${state.bottles.map((b) => `<option value="${esc(b.id)}">${esc(b.name)} (${num(b.stock_units)} u.)</option>`).join('')}</select></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Cantidad (+ entra / - sale)</label><input id="mvQty" type="number" step="0.5" required placeholder="Ej. 50 o -6" /></div>
          <div class="form-group"><label>Nota</label><input id="mvNote" placeholder="Ej. Compra proveedor" /></div>
        </div>
        <button type="submit" class="btn-primary">Aplicar al Inventario</button>
      </form>
    `);
  }

  async function saveMovement(ev) {
    ev.preventDefault();
    try {
      const itemType = document.getElementById('mvType').value;
      const reason = document.getElementById('mvReason').value;
      const fragId = document.getElementById('mvFrag').value;
      const botId = document.getElementById('mvBot').value;
      let delta = num(document.getElementById('mvQty').value);
      if ((reason === 'muestra' || reason === 'merma') && delta > 0) delta = -delta;

      await pbCreate('stock_movements', {
        item_type: itemType,
        movement_type: reason,
        fragrance: fragId || '',
        bottle: botId || '',
        quantity_delta: delta,
        unit_label: itemType === 'esencia_ml' ? 'ml' : 'unid',
        note: document.getElementById('mvNote').value.trim(),
      });

      if (itemType === 'esencia_ml' && fragId) {
        const f = state.fragrances.find((x) => x.id === fragId);
        if (f) await pbUpdate('fragrances', f.id, { oil_stock_ml: Math.max(0, Number((num(f.oil_stock_ml) + delta).toFixed(2))) });
      }
      if (itemType === 'frasco' && botId) {
        const b = state.bottles.find((x) => x.id === botId);
        if (b) await pbUpdate('bottles', b.id, { stock_units: Math.max(0, Math.round(num(b.stock_units) + delta)) });
      }

      closeModal();
      toast('Inventario actualizado');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  function openExpenseModal() {
    openModal('Registrar Gasto Operativo', `
      <form onsubmit="ADMIN.saveExpense(event)" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid-2">
          <div class="form-group"><label>Fecha</label><input id="exDate" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
          <div class="form-group"><label>Categoría</label><select id="exCat"><option value="insumos">Insumos / Esencias</option><option value="publicidad_ads">Publicidad / Ads</option><option value="empaques">Empaques / Etiquetas</option><option value="delivery">Delivery</option><option value="comisiones">Comisiones</option><option value="otros">Otros</option></select></div>
        </div>
        <div class="form-group"><label>Descripción *</label><input id="exDesc" required placeholder="Ej. Compra de 250 ml de perfumol + fijador" /></div>
        <div class="form-grid-2">
          <div class="form-group"><label>Monto (USD) *</label><input id="exUsd" type="number" step="0.01" required /></div>
          <div class="form-group"><label>Método de Pago</label><select id="exPay"><option value="pago_movil">Pago Móvil</option><option value="efectivo_usd">Efectivo USD</option><option value="zinli">Zinli</option><option value="binance">Binance</option></select></div>
        </div>
        <button type="submit" class="btn-primary">Guardar Gasto</button>
      </form>
    `);
  }

  async function saveExpense(ev) {
    ev.preventDefault();
    try {
      const usd = num(document.getElementById('exUsd').value);
      const rate = state.settings ? num(state.settings.bcv_rate) : 0;
      await pbCreate('expenses', {
        expense_date: `${document.getElementById('exDate').value} 12:00:00.000Z`,
        category: document.getElementById('exCat').value,
        description: document.getElementById('exDesc').value.trim(),
        amount_usd: usd,
        amount_ves: Number((usd * rate).toFixed(2)),
        bcv_rate: rate,
        payment_method: document.getElementById('exPay').value,
      });
      closeModal();
      toast('Gasto registrado');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  function openCostModal(id) {
    const c = state.costs.find((x) => x.id === id);
    if (!c) return;
    openModal('Editar Costo Unitario', `
      <form onsubmit="ADMIN.saveSimple(event,'cost_ledger','${esc(id)}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-group"><label>Concepto</label><input name="label" required value="${esc(c.label)}" /></div>
        <div class="form-group"><label>Costo Unitario (USD)</label><input type="number" step="0.01" name="unit_cost_usd" value="${num(c.unit_cost_usd)}" /></div>
        <div class="form-group"><label>Notas</label><input name="notes" value="${esc(c.notes || '')}" /></div>
        <button type="submit" class="btn-primary">Guardar Costo</button>
      </form>
    `);
  }

  // ---------------------------------------------------------------------------
  // 7. EMPRESA, LOGOS, COLORES DE MARCA Y CONFIGURACIÓN COMERCIAL
  // ---------------------------------------------------------------------------
  function renderCompanyTab(host) {
    const c = state.company || {};
    const s = state.settings || {};

    host.innerHTML = `
      <form class="panel-card" onsubmit="ADMIN.saveCompanyInfo(event)" style="display:flex; flex-direction:column; gap:14px;">
        <div class="panel-card-head">
          <h3 class="panel-card-title">Información de la Empresa e Identidad Visual (company_info)</h3>
          <button type="submit" class="btn-primary btn-sm">Guardar Empresa</button>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Nombre de la Empresa *</label><input id="cName" required value="${esc(c.company_name || 'PERFUMES LA FÓRMULA')}" /></div>
          <div class="form-group"><label>Eslogan</label><input id="cSlogan" value="${esc(c.slogan || '')}" /></div>
        </div>
        <div class="form-group"><label>Descripción para Footer y SEO</label><textarea id="cDesc" rows="2">${esc(c.description || '')}</textarea></div>
        <div class="form-grid-3">
          <div class="form-group"><label>WhatsApp (sin +, ej. 58412...)</label><input id="cWa" value="${esc(c.phone_whatsapp || '')}" /></div>
          <div class="form-group"><label>Teléfono Visible</label><input id="cPhoneDisp" value="${esc(c.phone_display || '')}" /></div>
          <div class="form-group"><label>Correo</label><input id="cEmail" type="email" value="${esc(c.email || '')}" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Dirección / Ciudad</label><input id="cAddr" value="${esc(c.address_line || '')}" /></div>
          <div class="form-group"><label>Horario</label><input id="cHours" value="${esc(c.business_hours || '')}" /></div>
          <div class="form-group"><label>RIF / ID Fiscal (opcional)</label><input id="cRif" value="${esc(c.tax_id_or_rif || '')}" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Instagram URL</label><input id="cIg" type="url" value="${esc(c.instagram_url || '')}" placeholder="https://instagram.com/..." /></div>
          <div class="form-group"><label>TikTok URL</label><input id="cTk" type="url" value="${esc(c.tiktok_url || '')}" placeholder="https://tiktok.com/..." /></div>
          <div class="form-group"><label>Facebook URL</label><input id="cFb" type="url" value="${esc(c.facebook_url || '')}" placeholder="https://facebook.com/..." /></div>
        </div>

        <h4 style="margin:6px 0 0 0; font-size:11px; text-transform:uppercase; color:var(--brand-deep);">Colores Globales de Marca (se aplican automáticamente a toda la web)</h4>
        <div class="form-grid-3">
          <div class="form-group"><label>Turquesa Principal</label><input id="cColPrimary" type="color" value="${esc(c.color_primary || '#00B4D8')}" /></div>
          <div class="form-group"><label>Turquesa Profundo (Botones)</label><input id="cColDeep" type="color" value="${esc(c.color_deep || '#00485C')}" /></div>
          <div class="form-group"><label>Abisal Oscuro (Hero / Marquee)</label><input id="cColAbyss" type="color" value="${esc(c.color_abyss || '#002530')}" /></div>
          <div class="form-group"><label>Hielo Suave (Footer / Franjas)</label><input id="cColTint" type="color" value="${esc(c.color_tint || '#E8F5F9')}" /></div>
          <div class="form-group"><label>Fondo General</label><input id="cColBg" type="color" value="${esc(c.color_bg || '#FAFBFD')}" /></div>
          <div class="form-group"><label>Acento Cálido (Roble)</label><input id="cColWarm" type="color" value="${esc(c.color_accent_warm || '#DBC5A0')}" /></div>
        </div>

        <h4 style="margin:6px 0 0 0; font-size:11px; text-transform:uppercase; color:var(--brand-deep);">Logos de la Empresa (opcional: si no subes archivo, usa el SVG oficial)</h4>
        <div class="form-grid-3">
          <div class="form-group"><label>Logo Horizontal</label><input id="cLogoH" type="file" accept="image/*" /></div>
          <div class="form-group"><label>Logo Apilado (Header)</label><input id="cLogoS" type="file" accept="image/*" /></div>
          <div class="form-group"><label>Favicon</label><input id="cFav" type="file" accept="image/*" /></div>
        </div>
      </form>

      <form class="panel-card" onsubmit="ADMIN.saveStoreSettings(event)" style="display:flex; flex-direction:column; gap:14px;">
        <div class="panel-card-head">
          <h3 class="panel-card-title">Configuración Comercial y Tasa BCV (store_settings)</h3>
          <button type="submit" class="btn-primary btn-sm">Guardar Configuración</button>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Tasa Oficial BCV (Bs.)</label><input id="sBcv" type="number" step="0.01" value="${num(s.bcv_rate)}" /></div>
          <div class="form-group"><label>Precio Combo Extras (USD)</label><input id="sCombo" type="number" step="0.01" value="${num(s.combo_extras_price_usd)}" /></div>
          <div class="form-group"><label>Descuento Dúo 2x (USD)</label><input id="sDuo" type="number" step="0.01" value="${num(s.duo_discount_usd)}" /></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Descuento Trío 3x (USD)</label><input id="sTrio" type="number" step="0.01" value="${num(s.trio_discount_usd)}" /></div>
          <div class="form-group"><label>Texto Marquee Superior</label><input id="sMarquee" value="${esc(s.marquee_text || '')}" /></div>
        </div>
      </form>
    `;
  }

  async function saveCompanyInfo(ev) {
    ev.preventDefault();
    try {
      const fd = new FormData();
      fd.append('company_name', document.getElementById('cName').value.trim());
      fd.append('slogan', document.getElementById('cSlogan').value.trim());
      fd.append('description', document.getElementById('cDesc').value.trim());
      fd.append('phone_whatsapp', document.getElementById('cWa').value.trim());
      fd.append('phone_display', document.getElementById('cPhoneDisp').value.trim());
      fd.append('email', document.getElementById('cEmail').value.trim());
      fd.append('address_line', document.getElementById('cAddr').value.trim());
      fd.append('business_hours', document.getElementById('cHours').value.trim());
      fd.append('tax_id_or_rif', document.getElementById('cRif').value.trim());
      fd.append('instagram_url', document.getElementById('cIg').value.trim());
      fd.append('tiktok_url', document.getElementById('cTk').value.trim());
      fd.append('facebook_url', document.getElementById('cFb').value.trim());
      fd.append('color_primary', document.getElementById('cColPrimary').value);
      fd.append('color_deep', document.getElementById('cColDeep').value);
      fd.append('color_abyss', document.getElementById('cColAbyss').value);
      fd.append('color_tint', document.getElementById('cColTint').value);
      fd.append('color_bg', document.getElementById('cColBg').value);
      fd.append('color_accent_warm', document.getElementById('cColWarm').value);
      fd.append('is_active', 'true');

      const lH = document.getElementById('cLogoH').files[0];
      const lS = document.getElementById('cLogoS').files[0];
      const fv = document.getElementById('cFav').files[0];
      if (lH) fd.append('logo_horizontal', lH);
      if (lS) fd.append('logo_stacked', lS);
      if (fv) fd.append('favicon', fv);

      if (state.company) await pbUpdate('company_info', state.company.id, fd);
      else await pbCreate('company_info', fd);

      toast('Información de empresa guardada');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  async function saveStoreSettings(ev) {
    ev.preventDefault();
    try {
      const payload = {
        bcv_rate: num(document.getElementById('sBcv').value),
        combo_extras_price_usd: num(document.getElementById('sCombo').value),
        duo_discount_usd: num(document.getElementById('sDuo').value),
        trio_discount_usd: num(document.getElementById('sTrio').value),
        marquee_text: document.getElementById('sMarquee').value.trim(),
        store_open: true,
      };
      if (state.settings) await pbUpdate('store_settings', state.settings.id, payload);
      else await pbCreate('store_settings', payload);
      toast('Configuración y tasa BCV actualizadas');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  // ---------------------------------------------------------------------------
  // HELPERS GENÉRICOS DE MODAL Y GUARDADO
  // ---------------------------------------------------------------------------
  async function saveSimple(ev, col, id) {
    ev.preventDefault();
    try {
      const form = ev.target;
      const payload = {};
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (!el.name) return;
        if (el.type === 'checkbox') payload[el.name] = el.checked;
        else if (el.type === 'number') payload[el.name] = num(el.value);
        else payload[el.name] = el.value.trim();
      });
      if (id) await pbUpdate(col, id, payload);
      else await pbCreate(col, payload);
      closeModal();
      toast('Guardado correctamente');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  async function deleteRecord(col, id) {
    if (!confirm('¿Seguro que deseas eliminar este registro?')) return;
    try {
      await pbDelete(col, id);
      closeModal();
      toast('Registro eliminado');
      await reloadAll();
    } catch (e) { alert(e.message); }
  }

  function openModal(title, html) {
    document.getElementById('adminModalTitle').textContent = title;
    document.getElementById('adminModalBody').innerHTML = html;
    document.getElementById('adminModal').classList.add('is-open');
  }

  function closeModal() {
    document.getElementById('adminModal').classList.remove('is-open');
  }

  function handleModalBackdrop(ev) {
    if (ev.target.id === 'adminModal') closeModal();
  }

  // Arranque
  window.addEventListener('DOMContentLoaded', () => {
    const defUrl = getDefaultPbUrl();
    const urlInput = document.getElementById('loginPbUrl');
    if (urlInput) urlInput.value = defUrl;

    try {
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (saved && saved.token && saved.pbUrl) {
        state.pbUrl = saved.pbUrl;
        state.token = saved.token;
        state.adminEmail = saved.adminEmail || '';
        enterAdminUI();
      }
    } catch (e) {}
  });

  return {
    handleLogin, logout, reloadAll, seedInitialData,
    switchTab, toggleSidebar, setPeriod, applyCustomDates, exportReportCSV,
    setOrderFilter, confirmOrderAndDeductStock, openOrderEditModal, saveOrderEdit, deleteOrder,
    openManualSaleModal, saveManualSale,
    setFragFilter, openFragranceModal, saveFragrance,
    openCategoryModal, openFamilyModal, openSizeModal, openBottleModal, openAddonModal,
    openMovementModal, saveMovement, openExpenseModal, saveExpense, openCostModal,
    saveCompanyInfo, saveStoreSettings, saveSimple, deleteRecord,
    closeModal, handleModalBackdrop,
  };
})();
