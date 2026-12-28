// =============================================================================
// COMPONENTS.JS · Componentes compartidos Edición Maison (Inicio + Tienda)
// Header 2 filas con logo centrado, Footer Soft Ice (#E5F4F8), Tarjetas,
// Modal BCV (solo lectura), Modal Detalle sticky, Modal Dúo/Trío, Test y Carrito
// =============================================================================
window.PLF = window.PLF || {};

(function (PLF) {
  let toastTimer = null;
  let toastCallback = null;

  const duoState = {
    mode: 'duo', // 'duo' | 'trio'
    initialized: false,
    slots: [
      { fragId: '', pres: 'essentiel', fero: false, df: false },
      { fragId: '', pres: 'extrait', fero: false, df: true },
      { fragId: '', pres: 'extrait', fero: false, df: false },
    ],
  };

  // ---------------------------------------------------------------------------
  // 1. MONTAJE DEL SHELL COMPARTIDO
  // ---------------------------------------------------------------------------
  PLF.mountShell = function (activePage) {
    PLF.state.page = activePage;
    const isHome = activePage === 'home';
    const isStore = activePage === 'store';

    const marqueeItem = `
      <span class="marquee-item">
        <span></span>
        <span class="marquee-sep" aria-hidden="true">
          <svg width="5" height="5" viewBox="0 0 6 6" fill="none"><circle cx="3" cy="3" r="2.2" fill="#00B4D8"/></svg>
        </span>
      </span>
    `.repeat(4);

    const famSubnavLinks = PLF.FAMILIES.filter((f) => f.id !== 'all')
      .map((f) => `<a class="header-subnav-link" href="tienda.html?familia=${f.id}">${f.label}</a>`)
      .join('');

    // Header de 1 fila exacto al mockup (Nav izq · Logo centro · Buscador/BCV/Moneda/Carrito der)
    const headerHost = document.getElementById('appHeaderHost');
    if (headerHost) {
      headerHost.innerHTML = `
        <header class="app-header">
          <div id="topMarquee" class="top-marquee" style="display: none;" aria-label="">
            <div class="marquee-track">
              <div class="marquee-group">${marqueeItem}</div>
              <div class="marquee-group" aria-hidden="true">${marqueeItem}</div>
            </div>
          </div>

          <div class="header-main-row">
            <nav class="desktop-nav" aria-label="Navegación principal">
              <a href="tienda.html" class="desktop-nav-link ${isStore ? 'is-active' : ''}">Tienda</a>
              <button type="button" class="desktop-nav-link" onclick="PLF.openDuoModal('duo')">Dúos &amp; Tríos</button>
              <button type="button" class="desktop-nav-link" onclick="PLF.openTestModal()">Test Olfativo</button>
              <a href="index.html" class="desktop-nav-link ${isHome ? 'is-active' : ''}">Inicio</a>
            </nav>

            <a id="headerBrandTrigger" class="brand-trigger" href="index.html" aria-label="Inicio">
              ${PLF.getBrandLogoSVG(156, 'brand-logo-mobile')}
              ${PLF.getStackedLogoSVG(44, 'brand-logo-stacked')}
            </a>

            <div class="header-right-tools">
              <form class="header-search-pill" onsubmit="PLF.handleSearchSubmit(event, 'desktop')">
                <svg class="icon-svg header-search-pill-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"></circle><path d="M20 20L16.5 16.5"></path></svg>
                <input
                  id="desktopSearchInput"
                  class="header-search-pill-input"
                  type="text"
                  placeholder="Buscar fragancia o código..."
                  oninput="PLF.handleSearchInput(this.value)"
                />
                <button type="button" id="desktopSearchClearBtn" class="search-clear-btn" onclick="PLF.clearSearch()" aria-label="Limpiar búsqueda">
                  <svg class="icon-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
                </button>
              </form>

              <button type="button" id="searchToggleBtn" class="mobile-search-btn" onclick="PLF.toggleSearchBar()" aria-label="Buscar">
                <svg class="icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"></circle><path d="M20 20L16.5 16.5"></path></svg>
                <span id="searchDot" class="search-dot"></span>
              </button>

              <button type="button" class="bcv-header-btn" onclick="PLF.openBcvModal()" aria-label="Ver tasa oficial BCV">
                <span class="bcv-status-dot"></span>
                <span id="bcvBadgeText">BCV: --</span>
              </button>

              <div class="currency-switch" role="group" aria-label="Cambiar moneda">
                <button type="button" id="currUSD" class="currency-btn" onclick="PLF.setCurrency('USD')">USD</button>
                <button type="button" id="currVES" class="currency-btn" onclick="PLF.setCurrency('VES')">Bs.</button>
              </div>

              <button type="button" class="header-cart-btn" onclick="PLF.openCartDrawer()" aria-label="Abrir carrito">
                <svg class="icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M6 8h12l-1 12.5H7L6 8Z"></path>
                  <path d="M9 8V6a3 3 0 0 1 6 0v2"></path>
                </svg>
                <span>(<span id="desktopCartBadge">0</span>)</span>
              </button>
            </div>
          </div>

          <!-- Sub-barra compacta exclusiva móvil con tasa BCV visible -->
          <div class="mobile-utility-bar">
            <span id="mobileHeaderTagline" class="mobile-utility-tagline">Alta Perfumería · 30 ml</span>
            <button type="button" class="mobile-bcv-pill" onclick="PLF.openBcvModal()" aria-label="Ver tasa oficial BCV">
              <span class="bcv-status-dot"></span>
              <span id="mobileBcvBadgeText">BCV: --</span>
            </button>
          </div>

          <form id="searchBarPanel" class="search-bar-panel" onsubmit="PLF.handleSearchSubmit(event, 'mobile')">
            <div class="search-bar-inner">
              <div class="search-field-wrap">
                <svg class="icon-svg search-field-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"></circle><path d="M20 20L16.5 16.5"></path></svg>
                <input
                  id="searchInput"
                  class="search-field-input"
                  type="text"
                  placeholder="Buscar fragancia, código o nota..."
                  oninput="PLF.handleSearchInput(this.value)"
                />
                <button type="button" id="searchClearBtn" class="search-clear-btn" onclick="PLF.clearSearch()" aria-label="Limpiar búsqueda">
                  <svg class="icon-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
                </button>
              </div>
              <button type="button" class="search-close-btn" onclick="PLF.closeSearchBar()" aria-label="Cerrar buscador">
                <svg class="icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
          </form>
        </header>
      `;
    }

    // Footer Soft Ice (4 columnas exactas al mockup)
    const footerHost = document.getElementById('appFooterHost');
    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="site-footer">
          <div class="footer-container">
            <div class="footer-grid">
              <div class="footer-col-brand">
                <h4 class="footer-col-title" id="footerStoreName">PERFUMES LA FÓRMULA</h4>
                <p id="footerTagline" class="footer-desc">
                  Alta perfumería de inspiración en formato portátil de 30 ml con presentaciones Extrait y Essentiel personalizables.
                </p>
                <div id="footerPayBadges" class="footer-pay-badges">
                  <span class="footer-pay-pill">USD</span>
                  <span class="footer-pay-pill">Pago Móvil BCV</span>
                </div>
              </div>

              <div>
                <h4 class="footer-col-title">Categorías</h4>
                <ul id="footerCategoriesList" class="footer-link-list">
                  <li><a class="footer-link" href="tienda.html">Tienda Completa</a></li>
                  <li><button type="button" class="footer-link" onclick="PLF.openDuoModal('duo')">Dúos &amp; Tríos</button></li>
                  <li><button type="button" class="footer-link" onclick="PLF.openTestModal()">Test Olfativo (30s)</button></li>
                </ul>
              </div>

              <div>
                <h4 class="footer-col-title">Atención al Cliente</h4>
                <ul class="footer-link-list">
                  <li><span class="footer-link" style="cursor:default;">Probador en Puerta</span></li>
                  <li><span class="footer-link" style="cursor:default;">Doble Fijación Opcional</span></li>
                  <li><span class="footer-link" style="cursor:default;">Refuerzo con Feromonas</span></li>
                  <li><button type="button" class="footer-link" onclick="PLF.openCartDrawer()">Ver mi Carrito</button></li>
                </ul>
              </div>

              <div class="footer-col-contact">
                <h4 class="footer-col-title">Contacto</h4>
                <ul class="footer-link-list">
                  <li><span id="footerAddressLine" class="footer-link" style="cursor:default;">Barquisimeto, Edo. Lara</span></li>
                  <li><span id="footerHoursLine" class="footer-link" style="cursor:default; opacity:0.85;"></span></li>
                  <li>
                    <a id="footerWaBtn" class="footer-link" href="https://wa.me/" target="_blank" rel="noopener noreferrer" style="font-weight:700; color:var(--brand-deep);">
                      <span id="footerWaLabel">WhatsApp Directo →</span>
                    </a>
                  </li>
                </ul>
                <div id="footerSocialLinks" class="footer-social-row"></div>
                <button type="button" class="footer-bcv-chip" onclick="PLF.openBcvModal()">
                  <span class="bcv-status-dot"></span>
                  <span>Tasa BCV: <strong id="footerBcvValue">Bs. --</strong></span>
                </button>
              </div>
            </div>

            <div class="footer-bottom">
              <p class="footer-copy">© <span id="footerYear">2026</span> PERFUMES LA FÓRMULA · Todos los derechos reservados.</p>
              <span class="footer-bottom-meta">30 ml · Extrait &amp; Essentiel · Barquisimeto</span>
            </div>
          </div>
        </footer>
      `;
      const yr = document.getElementById('footerYear');
      if (yr) yr.textContent = String(new Date().getFullYear());
    }

    // Overlays: Nav móvil + Modal BCV + Modal Detalle + Modal Dúo/Trío + Modal Test + Cart Drawer + Toast
    const overlaysHost = document.getElementById('appOverlaysHost');
    if (overlaysHost) {
      overlaysHost.innerHTML = `
        <nav class="bottom-nav" aria-label="Navegación móvil">
          <a href="index.html" id="mtab-home" class="nav-tab-btn ${isHome ? 'is-active' : ''}">
            <span class="nav-icon-box">
              <svg class="icon-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"></path><path d="M5 9.5V20h14V9.5"></path><path d="M9.5 20v-6h5v6"></path></svg>
            </span>
            <span class="nav-tab-label">Inicio</span>
          </a>

          <a href="tienda.html" id="mtab-store" class="nav-tab-btn ${isStore ? 'is-active' : ''}">
            <span class="nav-icon-box">
              <svg class="icon-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"></path><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"></path><path d="M5 12v8h14v-8"></path></svg>
            </span>
            <span class="nav-tab-label">Tienda</span>
          </a>

          <button type="button" id="mtab-duo" class="nav-tab-btn" onclick="PLF.openDuoModal('duo')">
            <span class="nav-icon-box">
              <svg class="icon-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>
            </span>
            <span class="nav-tab-label">Dúos</span>
          </button>

          <button type="button" id="mtab-test" class="nav-tab-btn" onclick="PLF.openTestModal()">
            <span class="nav-icon-box">
              <svg class="icon-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"></path></svg>
            </span>
            <span class="nav-tab-label">Test</span>
          </button>

          <button type="button" id="mtab-cart" class="nav-tab-btn" onclick="PLF.openCartDrawer()">
            <span class="nav-icon-box">
              <svg class="icon-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 12.5H7L6 8Z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2"></path></svg>
              <span id="cartBadge" class="cart-badge">0</span>
            </span>
            <span class="nav-tab-label">Carrito</span>
          </button>
        </nav>

        <!-- MODAL BCV (SOLO LECTURA) -->
        <div id="bcvModal" class="modal-overlay is-centered" role="dialog" aria-modal="true" aria-label="Tasa Oficial BCV" onclick="PLF.handleBackdropClick(event, 'bcvModal')">
          <div class="modal-card">
            <div class="modal-header">
              <div>
                <h3 class="modal-title">Tasa Oficial BCV</h3>
                <p id="bcvModalSubtitle" class="modal-subtitle">Consultando tasa vigente...</p>
              </div>
              <button type="button" class="modal-close-btn" onclick="PLF.closeBcvModal()" aria-label="Cerrar">
                <svg class="icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
            <div class="modal-body">
              <div class="bcv-rate-card">
                <p class="bcv-rate-eyebrow">Tasa de cambio vigente</p>
                <p id="bcvRateDisplay" class="bcv-rate-value">Bs. --</p>
                <span class="bcv-rate-unit">1 USD · Referencia Oficial BCV</span>
              </div>
              <p class="bcv-helper-text">Todos los precios en bolívares se calculan automáticamente con la tasa oficial vigente configurada en la tienda.</p>
              <div class="bcv-modal-actions">
                <button type="button" class="btn-primary is-full" onclick="PLF.closeBcvModal()">Entendido</button>
              </div>
            </div>
          </div>
        </div>

        <!-- MODAL DETALLE DE PERFUME (IMAGEN FIJA A LA IZQUIERDA) -->
        <div id="detailModal" class="modal-overlay" role="dialog" aria-modal="true" aria-label="Detalle del perfume" onclick="PLF.handleBackdropClick(event, 'detailModal')">
          <div class="modal-card">
            <div class="pdp-modal-header">
              <div id="detailBreadcrumb" class="pdp-breadcrumb">
                <span>Inicio</span>
                <span class="pdp-breadcrumb-sep">/</span>
                <span>Fragancias</span>
              </div>
              <button type="button" class="modal-close-btn" onclick="PLF.closeDetailModal()" aria-label="Cerrar detalle">
                <svg class="icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
            <div id="detailModalBody" class="modal-body"></div>
          </div>
        </div>

        <!-- MODAL CONSTRUCTOR DE DÚO / TRÍO -->
        <div id="duoModal" class="modal-overlay" role="dialog" aria-modal="true" aria-label="Arma tu Dúo o Trío" onclick="PLF.handleBackdropClick(event, 'duoModal')">
          <div class="modal-card">
            <div class="modal-header">
              <div>
                <h3 class="modal-title">Arma tu Dúo o Trío</h3>
                <p class="modal-subtitle">Combina 2 o 3 fragancias de 30 ml en un solo envío</p>
              </div>
              <button type="button" class="modal-close-btn" onclick="PLF.closeDuoModal()" aria-label="Cerrar constructor">
                <svg class="icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
            <div id="duoModalBody" class="modal-body"></div>
          </div>
        </div>

        <!-- MODAL TEST OLFATIVO -->
        <div id="testModal" class="modal-overlay" role="dialog" aria-modal="true" aria-label="Test Tu Perfume Ideal" onclick="PLF.handleBackdropClick(event, 'testModal')">
          <div class="modal-card" style="height: 92dvh;">
            <div class="modal-header">
              <button type="button" id="testBackBtn" class="modal-close-btn" onclick="PLF.testGoBack()" aria-label="Paso anterior" style="visibility: hidden;">
                <svg class="icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"></path></svg>
              </button>
              <div style="text-align: center; flex: 1;">
                <h3 class="modal-title" style="font-size: 12px;">Tu Perfume Ideal</h3>
                <p id="testStepSubtitle" class="modal-subtitle">Paso 1 de 4</p>
              </div>
              <button type="button" class="modal-close-btn" onclick="PLF.closeTestModal()" aria-label="Cerrar test">
                <svg class="icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
            <div class="quiz-progress-wrap">
              <div class="quiz-progress-track">
                <div id="testProgressFill" class="quiz-progress-fill" style="width: 25%;"></div>
              </div>
            </div>
            <div id="testModalBody" class="modal-body"></div>
          </div>
        </div>

        <!-- DRAWER LATERAL DEL CARRITO -->
        <div id="cartDrawer" class="drawer-overlay" role="dialog" aria-modal="true" aria-label="Tu Carrito" onclick="PLF.handleBackdropClick(event, 'cartDrawer')">
          <div class="drawer-panel">
            <div class="modal-header">
              <div>
                <h3 id="cartDrawerTitle" class="modal-title">Tu Carrito</h3>
                <p class="modal-subtitle">Confirmación directa por WhatsApp</p>
              </div>
              <button type="button" class="modal-close-btn" onclick="PLF.closeCartDrawer()" aria-label="Cerrar carrito">
                <svg class="icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
            <div id="cartDrawerBody" class="drawer-body"></div>
            <div id="cartDrawerFooter" class="drawer-footer" style="display: none;"></div>
          </div>
        </div>

        <!-- TOAST -->
        <div id="toastBar" class="toast-bar" role="status" aria-live="polite">
          <span class="bcv-status-dot"></span>
          <span id="toastMsg">Listo</span>
          <button type="button" id="toastActionBtn" class="toast-btn" onclick="PLF.triggerToastAction()">Ver carrito</button>
        </div>
      `;
    }

    PLF.syncCurrencyButtons();
    PLF.updateCartBadge();

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        PLF.closeBcvModal();
        PLF.closeDetailModal();
        PLF.closeDuoModal();
        PLF.closeCartDrawer();
        if (PLF.state.testOpen) PLF.closeTestModal();
        if (PLF.state.searchOpen) PLF.closeSearchBar();
      }
    });
  };

  // ---------------------------------------------------------------------------
  // 2. SINCRONIZACIÓN GLOBAL
  // ---------------------------------------------------------------------------
  PLF.syncCurrencyButtons = function () {
    const usdBtn = document.getElementById('currUSD');
    const vesBtn = document.getElementById('currVES');
    if (usdBtn) usdBtn.classList.toggle('is-active', PLF.state.currency === 'USD');
    if (vesBtn) vesBtn.classList.toggle('is-active', PLF.state.currency === 'VES');
  };

  PLF.setCurrency = function (curr) {
    PLF.state.currency = curr === 'VES' ? 'VES' : 'USD';
    PLF.saveCurrency();
    PLF.syncCurrencyButtons();
    PLF.refreshAll();
  };

  PLF.syncGlobalUI = function () {
    const st = PLF.state;

    const marqueeEl = document.getElementById('topMarquee');
    if (marqueeEl) {
      const clean = String(st.marqueeText || '').trim();
      if (!clean) {
        marqueeEl.style.display = 'none';
      } else {
        marqueeEl.style.display = 'flex';
        marqueeEl.setAttribute('aria-label', clean);
        marqueeEl.querySelectorAll('.marquee-item > span:first-child').forEach((sp) => {
          sp.textContent = clean;
        });
      }
    }

    const c = PLF.COMPANY;
    const brandTrigger = document.getElementById('headerBrandTrigger');
    if (brandTrigger) {
      const mobLogo = c.logoHorizontalUrl
        ? `<img class="brand-logo-mobile" src="${c.logoHorizontalUrl}" alt="${PLF.escapeHtml(c.name)}" style="object-fit:contain;" />`
        : PLF.getBrandLogoSVG(156, 'brand-logo-mobile');
      const deskLogo = (c.logoStackedUrl || c.logoHorizontalUrl)
        ? `<img class="brand-logo-stacked" src="${c.logoStackedUrl || c.logoHorizontalUrl}" alt="${PLF.escapeHtml(c.name)}" style="object-fit:contain;" />`
        : PLF.getStackedLogoSVG(44, 'brand-logo-stacked');
      brandTrigger.innerHTML = mobLogo + deskLogo;
    }

    const footerTag = document.getElementById('footerTagline');
    if (footerTag) footerTag.textContent = c.description || c.slogan || st.tagline;

    const footerName = document.getElementById('footerStoreName');
    if (footerName) footerName.textContent = c.name || st.storeName;

    const footerCopy = document.querySelector('.footer-copy');
    if (footerCopy) {
      footerCopy.innerHTML = `© <span id="footerYear">${new Date().getFullYear()}</span> ${PLF.escapeHtml(c.name || st.storeName)}${c.taxId ? ` · ${PLF.escapeHtml(c.taxId)}` : ''} · Todos los derechos reservados.`;
    }

    const payHost = document.getElementById('footerPayBadges');
    if (payHost && Array.isArray(c.paymentMethods)) {
      payHost.innerHTML = c.paymentMethods.map((m) => `<span class="footer-pay-pill">${PLF.escapeHtml(m)}</span>`).join('');
    }

    const catHost = document.getElementById('footerCategoriesList');
    if (catHost) {
      const catItems = PLF.CATEGORIES.map((cat) => `<li><a class="footer-link" href="tienda.html?categoria=${PLF.escapeHtml(cat.slug)}">Línea ${PLF.escapeHtml(cat.name)}</a></li>`).join('');
      catHost.innerHTML = `
        <li><a class="footer-link" href="tienda.html">Tienda Completa</a></li>
        ${catItems}
        <li><button type="button" class="footer-link" onclick="PLF.openDuoModal('duo')">Dúos &amp; Tríos</button></li>
        <li><button type="button" class="footer-link" onclick="PLF.openTestModal()">Test Olfativo (30s)</button></li>
      `;
    }

    const addrEl = document.getElementById('footerAddressLine');
    if (addrEl) addrEl.textContent = c.addressLine || 'Barquisimeto, Edo. Lara';
    const hrsEl = document.getElementById('footerHoursLine');
    if (hrsEl) {
      hrsEl.textContent = c.businessHours || '';
      hrsEl.style.display = c.businessHours ? 'inline-flex' : 'none';
    }

    const footerWa = document.getElementById('footerWaBtn');
    const footerWaLbl = document.getElementById('footerWaLabel');
    if (footerWa) {
      const cleanPhone = (c.phoneWhatsapp || st.whatsappNumber || '').replace(/[^0-9]/g, '');
      const waMsg = encodeURIComponent(`Hola ${c.name || st.storeName}, quisiera recibir asesoría sobre sus perfumes y Dúos de 30 ml.`);
      footerWa.href = cleanPhone ? `https://wa.me/${cleanPhone}?text=${waMsg}` : `https://wa.me/?text=${waMsg}`;
      if (footerWaLbl) footerWaLbl.textContent = c.phoneDisplay ? `WhatsApp: ${c.phoneDisplay}` : 'WhatsApp Directo →';
    }

    const socHost = document.getElementById('footerSocialLinks');
    if (socHost) {
      const links = [];
      if (c.instagramUrl) links.push(`<a class="footer-pay-pill" href="${PLF.escapeHtml(c.instagramUrl)}" target="_blank" rel="noopener noreferrer">Instagram</a>`);
      if (c.tiktokUrl) links.push(`<a class="footer-pay-pill" href="${PLF.escapeHtml(c.tiktokUrl)}" target="_blank" rel="noopener noreferrer">TikTok</a>`);
      if (c.facebookUrl) links.push(`<a class="footer-pay-pill" href="${PLF.escapeHtml(c.facebookUrl)}" target="_blank" rel="noopener noreferrer">Facebook</a>`);
      socHost.innerHTML = links.join('');
    }

    document.title = st.page === 'store'
      ? `Tienda · ${st.storeName}`
      : `${st.storeName} · Colección 30 ml`;

    const badge = document.getElementById('bcvBadgeText');
    const mobileBadge = document.getElementById('mobileBcvBadgeText');
    const mobileTagline = document.getElementById('mobileHeaderTagline');
    const display = document.getElementById('bcvRateDisplay');
    const sub = document.getElementById('bcvModalSubtitle');
    const footerBcv = document.getElementById('footerBcvValue');

    if (mobileTagline) {
      mobileTagline.textContent = st.tagline || 'Alta Perfumería · 30 ml';
    }

    if (st.bcvRate > 0) {
      const formatted = `Bs. ${PLF.fmtNumVE(st.bcvRate)}`;
      if (badge) badge.textContent = `BCV: ${formatted}`;
      if (mobileBadge) mobileBadge.textContent = `BCV: ${formatted}`;
      if (display) display.textContent = formatted;
      if (footerBcv) footerBcv.textContent = formatted;
      if (sub) sub.textContent = st.bcvUpdatedAt ? `Actualizada: ${st.bcvUpdatedAt}` : st.bcvSource;
    } else {
      const fallbackTxt = st.dbStatus === 'loading' ? 'BCV: ...' : 'BCV: --';
      if (badge) badge.textContent = fallbackTxt;
      if (mobileBadge) mobileBadge.textContent = fallbackTxt;
      if (display) display.textContent = 'Bs. --';
      if (footerBcv) footerBcv.textContent = 'Bs. --';
      if (sub) sub.textContent = st.bcvSource;
    }

    const alertBanner = document.getElementById('configAlertBanner');
    if (alertBanner) {
      alertBanner.textContent = st.configWarning || '';
      alertBanner.classList.toggle('is-visible', Boolean(st.configWarning));
    }

    if (document.getElementById('detailModal')?.classList.contains('is-open')) PLF.renderDetailModal();
    if (document.getElementById('duoModal')?.classList.contains('is-open')) PLF.renderDuoModal();
    if (st.testOpen) PLF.renderTestModal();
    if (st.cartOpen) PLF.renderCartDrawer();
  };

  PLF.refreshAll = function () {
    PLF.syncGlobalUI();
    if (typeof PLF.renderPage === 'function') PLF.renderPage();
  };

  // ---------------------------------------------------------------------------
  // 3. BUSCADOR SINCRONIZADO
  // ---------------------------------------------------------------------------
  PLF.toggleSearchBar = function () {
    if (PLF.state.searchOpen) {
      PLF.closeSearchBar();
    } else {
      PLF.state.searchOpen = true;
      document.getElementById('searchBarPanel')?.classList.add('is-open');
      document.getElementById('searchToggleBtn')?.classList.add('is-active');
      setTimeout(() => document.getElementById('searchInput')?.focus(), 70);
    }
  };

  PLF.closeSearchBar = function () {
    PLF.state.searchOpen = false;
    document.getElementById('searchBarPanel')?.classList.remove('is-open');
    document.getElementById('searchToggleBtn')?.classList.remove('is-active');
  };

  PLF.syncSearchInputs = function (val) {
    const mIn = document.getElementById('searchInput');
    const dIn = document.getElementById('desktopSearchInput');
    const sIn = document.getElementById('storeSearchInput');
    if (mIn && mIn.value !== val) mIn.value = val;
    if (dIn && dIn.value !== val) dIn.value = val;
    if (sIn && sIn.value !== val) sIn.value = val;

    const hasVal = val.trim().length > 0;
    document.getElementById('searchClearBtn')?.classList.toggle('is-visible', hasVal);
    document.getElementById('desktopSearchClearBtn')?.classList.toggle('is-visible', hasVal);
    document.getElementById('storeSearchClearBtn')?.classList.toggle('is-visible', hasVal);
    document.getElementById('searchDot')?.classList.toggle('is-visible', hasVal);
  };

  PLF.handleSearchInput = function (val) {
    PLF.state.searchQuery = val;
    PLF.syncSearchInputs(val);
    if (PLF.state.page === 'store' && typeof PLF.renderCatalog === 'function') {
      PLF.renderCatalog();
    }
  };

  PLF.handleSearchSubmit = function (event, source) {
    event.preventDefault();
    const q = PLF.state.searchQuery.trim();
    if (PLF.state.page !== 'store') {
      window.location.href = q ? `tienda.html?buscar=${encodeURIComponent(q)}` : 'tienda.html';
    } else if (source === 'header') {
      PLF.closeSearchBar();
    }
  };

  PLF.clearSearch = function () {
    PLF.state.searchQuery = '';
    PLF.syncSearchInputs('');
    if (PLF.state.page === 'store' && typeof PLF.renderCatalog === 'function') {
      PLF.renderCatalog();
    }
  };

  // ---------------------------------------------------------------------------
  // 4. COMPONENTE TARJETA DE PERFUME
  // ---------------------------------------------------------------------------
  PLF.buildPerfumeCardHTML = function (frag) {
    const famInfo = PLF.FAMILIES.find((x) => x.id === frag.family);
    const famTag = famInfo ? famInfo.singular : frag.family;
    const safeId = PLF.escapeHtml(frag.id);
    const extUSD = PLF.getPresentationPriceUSD('extrait');
    const essUSD = PLF.getPresentationPriceUSD('essentiel');
    const codePrefix = frag.code ? `${PLF.escapeHtml(frag.code)} · ` : '';

    return `
      <article class="perfume-card" onclick="PLF.openDetailModal('${safeId}')">
        <div class="card-visual">
          ${frag.code ? `<span class="card-code-pill">${PLF.escapeHtml(frag.code)}</span>` : ''}
          <span class="card-brand-pill" aria-hidden="true">
            <span class="card-brand-pill-main">TENDENCIA</span>
            <span class="card-brand-pill-sub">OLFATIVA A:</span>
          </span>
          ${PLF.getBottleSVG(frag, 'extrait', 'card')}
        </div>
        <div class="card-info">
          <div class="card-info-top">
            <h3 class="card-name">${codePrefix}${PLF.escapeHtml(frag.name)}</h3>
            <p class="card-subtitle-line">${frag.tendencia ? `Tendencia: ${PLF.escapeHtml(frag.tendencia)}` : `Extrait de Parfum · ${PLF.escapeHtml(famTag)}`}</p>
            <div class="card-tags-row">
              ${frag.categoryName ? `<span class="card-cat-pill">${PLF.escapeHtml(frag.categoryName)}</span>` : ''}
              <span class="card-family-pill">${PLF.escapeHtml(famTag)}</span>
              <span class="card-gender-pill">${PLF.escapeHtml(frag.gender)}</span>
            </div>
            <div class="card-stars" aria-label="Fijación ${Math.max(1, Math.min(5, Math.round(Number(frag.fixBase) || 5)))} de 5">
              ${PLF.getCardStarsSVG(frag.fixBase, 12)}
            </div>
          </div>
          <div class="card-info-bottom">
            <div class="card-price-row">
              <span class="card-price-main">${PLF.fmtActive(extUSD)} <span style="font-size:9px; font-weight:700; color:var(--muted);">/ ${PLF.fmtAlt(extUSD)}</span></span>
              <span class="card-price-sec">Essentiel ${PLF.fmtActive(essUSD)}</span>
            </div>
            <button type="button" class="card-add-btn" onclick="event.stopPropagation(); PLF.openDetailModal('${safeId}')">
              <svg class="icon-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6 8h12l-1 12.5H7L6 8Z"></path>
                <path d="M9 8V6a3 3 0 0 1 6 0v2"></path>
              </svg>
              <span>Añadir al carrito</span>
            </button>
          </div>
        </div>
      </article>
    `;
  };

  PLF.buildSkeletonCardsHTML = function (count = 4) {
    return Array.from({ length: count }).map(() => `
      <div class="skeleton-card">
        <div class="skeleton-box" style="height: 150px;"></div>
        <div class="skeleton-box" style="height: 14px; width: 72%;"></div>
        <div class="skeleton-box" style="height: 16px; width: 46%;"></div>
        <div class="skeleton-box" style="height: 36px; width: 100%; margin-top: 6px;"></div>
      </div>
    `).join('');
  };

  // ---------------------------------------------------------------------------
  // 5. MODAL BCV (SOLO LECTURA)
  // ---------------------------------------------------------------------------
  PLF.openBcvModal = function () {
    PLF.syncGlobalUI();
    document.getElementById('bcvModal')?.classList.add('is-open');
  };

  PLF.closeBcvModal = function () {
    document.getElementById('bcvModal')?.classList.remove('is-open');
  };

  // ---------------------------------------------------------------------------
  // 5B. MODAL CONSTRUCTOR DE DÚO / TRÍO (#duoModal)
  // ---------------------------------------------------------------------------
  function ensureDuoSlots() {
    if (PLF.FRAGRANCES.length === 0) return;
    const dayFrag = PLF.FRAGRANCES.find((f) => Array.isArray(f.occasions) && f.occasions.includes('diario')) || PLF.FRAGRANCES[0];
    const nightFrag = PLF.FRAGRANCES.find((f) => f.id !== dayFrag.id && Array.isArray(f.occasions) && f.occasions.includes('noche'))
      || PLF.FRAGRANCES.find((f) => f.id !== dayFrag.id)
      || dayFrag;
    const thirdFrag = PLF.FRAGRANCES.find((f) => f.id !== dayFrag.id && f.id !== nightFrag.id)
      || PLF.FRAGRANCES[2]
      || nightFrag;
    const defaults = [dayFrag.id, nightFrag.id, thirdFrag.id];

    duoState.slots.forEach((s, idx) => {
      if (!s.fragId || !PLF.FRAGRANCES.some((f) => f.id === s.fragId)) {
        s.fragId = defaults[idx] || PLF.FRAGRANCES[0].id;
      }
    });
    duoState.initialized = true;
  }

  PLF.openDuoModal = function (mode = 'duo') {
    if (PLF.state.dbStatus === 'loading') {
      PLF.showToast('Cargando fragancias...');
      return;
    }
    if (PLF.FRAGRANCES.length === 0) {
      PLF.showToast('Aún no hay fragancias activas');
      return;
    }
    PLF.closeDetailModal();
    PLF.closeBcvModal();
    PLF.closeCartDrawer();
    if (PLF.state.testOpen) PLF.closeTestModal();

    duoState.mode = mode === 'trio' ? 'trio' : 'duo';
    ensureDuoSlots();
    PLF.renderDuoModal();
    document.getElementById('duoModal')?.classList.add('is-open');
  };

  PLF.closeDuoModal = function () {
    document.getElementById('duoModal')?.classList.remove('is-open');
  };

  PLF.setDuoMode = function (mode) {
    duoState.mode = mode === 'trio' ? 'trio' : 'duo';
    PLF.renderDuoModal();
  };

  PLF.applyDuoPreset = function (preset) {
    ensureDuoSlots();
    if (preset === 'daynight') {
      duoState.slots[0].pres = 'essentiel'; duoState.slots[0].fero = false; duoState.slots[0].df = false;
      duoState.slots[1].pres = 'extrait'; duoState.slots[1].fero = false; duoState.slots[1].df = true;
      duoState.slots[2].pres = 'extrait'; duoState.slots[2].fero = true; duoState.slots[2].df = false;
    } else if (preset === 'extrait') {
      duoState.slots.forEach((s) => { s.pres = 'extrait'; s.fero = false; s.df = false; });
    } else if (preset === 'full') {
      duoState.slots.forEach((s) => { s.pres = 'extrait'; s.fero = true; s.df = true; });
    }
    PLF.renderDuoModal();
  };

  PLF.setDuoSlotFrag = function (idx, fragId) {
    if (!duoState.slots[idx]) return;
    duoState.slots[idx].fragId = fragId;
    PLF.renderDuoModal();
  };

  PLF.setDuoSlotPres = function (idx, presId) {
    if (!duoState.slots[idx]) return;
    duoState.slots[idx].pres = presId;
    PLF.renderDuoModal();
  };

  PLF.toggleDuoSlotExtra = function (idx, key) {
    if (!duoState.slots[idx]) return;
    if (key === 'fero') duoState.slots[idx].fero = !duoState.slots[idx].fero;
    if (key === 'df') duoState.slots[idx].df = !duoState.slots[idx].df;
    PLF.renderDuoModal();
  };

  PLF.addDuoToCart = function () {
    ensureDuoSlots();
    const cnt = duoState.mode === 'trio' ? 3 : 2;
    duoState.slots.slice(0, cnt).forEach((s) => {
      if (s.fragId) PLF.addToCart(s.fragId, s.pres, s.fero, s.df, 1, false);
    });
    PLF.closeDuoModal();
    PLF.openCartDrawer();
    PLF.showToast(`${cnt === 3 ? 'Trío (3 frascos)' : 'Dúo (2 frascos)'} agregado al carrito`);
  };

  PLF.renderDuoModal = function () {
    const body = document.getElementById('duoModalBody');
    if (!body) return;

    ensureDuoSlots();
    const cnt = duoState.mode === 'trio' ? 3 : 2;
    const activeSlots = duoState.slots.slice(0, cnt);
    const defSize = PLF.getDefaultSize();
    const sizeLbl = defSize ? defSize.label : '30 ml';
    const roles = ['Frasco 1 · Día', 'Frasco 2 · Noche', 'Frasco 3 · Eventos'];

    let totalUSD = 0;
    let savingsUSD = 0;

    const slotsHTML = activeSlots.map((slot, idx) => {
      const frag = PLF.FRAGRANCES.find((f) => f.id === slot.fragId) || PLF.FRAGRANCES[0];
      const unit = PLF.getUnitPrice(slot.pres, slot.fero, slot.df, defSize ? defSize.id : null);
      totalUSD += unit.totalUSD;
      savingsUSD += unit.savingsUSD;

      const opts = PLF.FRAGRANCES.map((f) => {
        const label = f.code ? `[${f.code}] ${f.name}` : f.name;
        return `<option value="${PLF.escapeHtml(f.id)}" ${f.id === frag.id ? 'selected' : ''}>${PLF.escapeHtml(label)}</option>`;
      }).join('');

      return `
        <div class="duo-slot-card">
          <div class="duo-slot-top">
            <div class="duo-slot-thumb">
              ${PLF.getBottleSVG(frag, slot.pres, 'card', slot.fero, slot.df, { sizeLabel: sizeLbl })}
            </div>
            <div class="duo-slot-meta">
              <div class="duo-slot-head">
                <span class="duo-slot-role">${roles[idx]}</span>
                <span class="duo-slot-price">${PLF.fmtActive(unit.totalUSD)}</span>
              </div>
              <div class="duo-select-wrap">
                <select class="duo-select" aria-label="Elegir perfume ${idx + 1}" onchange="PLF.setDuoSlotFrag(${idx}, this.value)">
                  ${opts}
                </select>
                <svg class="icon-svg duo-select-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9l6 6 6-6"/></svg>
              </div>
            </div>
          </div>

          <div class="duo-mini-row">
            <button type="button" class="duo-mini-btn ${slot.pres === 'extrait' ? 'is-active' : ''}" onclick="PLF.setDuoSlotPres(${idx}, 'extrait')">Extrait</button>
            <button type="button" class="duo-mini-btn ${slot.pres === 'essentiel' ? 'is-active' : ''}" onclick="PLF.setDuoSlotPres(${idx}, 'essentiel')">Essentiel</button>
          </div>
          <div class="duo-mini-row">
            <button type="button" class="duo-mini-btn is-extra ${slot.fero ? 'is-active' : ''}" onclick="PLF.toggleDuoSlotExtra(${idx}, 'fero')">+ Feromonas</button>
            <button type="button" class="duo-mini-btn is-extra ${slot.df ? 'is-active' : ''}" onclick="PLF.toggleDuoSlotExtra(${idx}, 'df')">+ Doble Fij.</button>
          </div>
        </div>
      `;
    }).join('');

    const packDisc = cnt === 3 ? (PLF.state.trioDiscountUSD || 0) : (PLF.state.duoDiscountUSD || 0);
    totalUSD = Math.max(0, Number((totalUSD - packDisc).toFixed(2)));
    savingsUSD = Number((savingsUSD + packDisc).toFixed(2));

    body.innerHTML = `
      <div class="duo-mode-bar">
        <div class="duo-tabs" role="tablist">
          <button type="button" class="duo-tab ${cnt === 2 ? 'is-active' : ''}" onclick="PLF.setDuoMode('duo')">Dúo (2 Frascos)</button>
          <button type="button" class="duo-tab ${cnt === 3 ? 'is-active' : ''}" onclick="PLF.setDuoMode('trio')">Trío (3 Frascos)</button>
        </div>
        <div class="duo-presets">
          <button type="button" class="duo-preset-btn" onclick="PLF.applyDuoPreset('daynight')">Día &amp; Noche</button>
          <button type="button" class="duo-preset-btn" onclick="PLF.applyDuoPreset('extrait')">Todo Extrait</button>
          <button type="button" class="duo-preset-btn" onclick="PLF.applyDuoPreset('full')">Full Potencia</button>
        </div>
      </div>

      <div class="duo-slots-grid ${cnt === 3 ? 'is-trio' : ''}">
        ${slotsHTML}
      </div>

      <div class="duo-summary-bar">
        <div class="duo-summary-top">
          <div>
            <div style="font-size:9px; font-weight:700; letter-spacing:0.14em; text-transform:uppercase; color:var(--brand-deep);">Total ${cnt === 3 ? 'Trío (3× ' + PLF.escapeHtml(sizeLbl) + ')' : 'Dúo (2× ' + PLF.escapeHtml(sizeLbl) + ')'}</div>
            <div style="font-family:var(--font-sans); font-size:28px; font-weight:700; color:var(--grafito); line-height:1.05; margin-top:2px;">${PLF.fmtActive(totalUSD)}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:12px; font-weight:700; color:var(--brand-deep);">${PLF.fmtAlt(totalUSD)}</div>
            ${savingsUSD > 0 ? `<div style="font-size:10px; font-weight:700; color:var(--roble-text); margin-top:2px;">Ahorro Combo extras: -${PLF.fmtActive(savingsUSD)}</div>` : '<div style="font-size:10px; color:var(--muted); margin-top:2px;">Probador + tiras olfativas incluidos</div>'}
          </div>
        </div>
        <button type="button" class="btn-primary is-full" onclick="PLF.addDuoToCart()">
          <span>Agregar ${cnt === 3 ? 'Trío' : 'Dúo'} al carrito · ${PLF.fmtActive(totalUSD)}</span>
        </button>
      </div>
    `;
  };

  // ---------------------------------------------------------------------------
  // 6. MODAL DETALLE DE PERFUME (IMAGEN FIJA A LA IZQUIERDA + TAMBIÉN TE PUEDE INTERESAR)
  // ---------------------------------------------------------------------------
  function getGenderDisplayLabel(gender) {
    const g = String(gender || '').trim().toLowerCase();
    if (g === 'masculino') return 'Caballero';
    if (g === 'femenino') return 'Dama';
    return gender || 'Unisex';
  }

  function buildAboutParagraph(frag, fam) {
    if (frag.reason && frag.reason.trim()) {
      const clean = frag.reason.trim();
      const cap = clean.charAt(0).toUpperCase() + clean.slice(1);
      return cap.endsWith('.') ? cap : `${cap}.`;
    }
    const famDesc = fam ? fam.desc : 'Aroma seleccionado en formato de 30 ml.';
    return `Fragancia de perfil ${fam ? fam.singular.toLowerCase() : 'exclusivo'}. ${famDesc}`;
  }

  function buildNotesChipsHTML(frag) {
    let items = Array.isArray(frag.notes) ? frag.notes : [];

    if (items.length === 0) {
      const raw = [frag.salida, frag.corazon, frag.fondo, frag.shortNotes].filter(Boolean).join(',');
      const seen = new Set();
      items = raw
        .split(/[,;·|\n]+/)
        .map((n) => n.trim())
        .filter((n) => {
          if (!n) return false;
          const k = n.toLowerCase();
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
    }

    if (items.length === 0) {
      return '<span class="pdp-note-chip">Esencia artesanal</span>';
    }

    return items
      .map((note) => `<span class="pdp-note-chip">${PLF.escapeHtml(note)}</span>`)
      .join('');
  }

  function getRelatedFragrances(currentFrag, limit = 4) {
    const others = PLF.FRAGRANCES.filter((f) => f.id !== currentFrag.id);
    if (others.length === 0) return [];

    const scored = others.map((f) => {
      let score = 0;
      if (f.family === currentFrag.family) score += 4;
      if (f.secondaryFamily && f.secondaryFamily === currentFrag.family) score += 2;
      if (f.gender === currentFrag.gender) score += 1;
      return { frag: f, score };
    });

    scored.sort((a, b) => b.score - a.score || a.frag.sortOrder - b.frag.sortOrder);
    return scored.slice(0, limit).map((x) => x.frag);
  }

  PLF.openDetailModal = function (fragId, pres = 'extrait', fero = false, df = false) {
    const st = PLF.state;
    const defSize = PLF.getDefaultSize();
    const defBottle = PLF.getDefaultBottle();

    st.detailId = fragId;
    st.detailPres = pres;
    st.detailSizeId = defSize ? defSize.id : '';
    st.detailBottleId = defBottle ? defBottle.id : '';
    st.detailFero = fero;
    st.detailDf = df;
    st.detailQty = 1;
    PLF.renderDetailModal();
    const modal = document.getElementById('detailModal');
    if (modal) modal.classList.add('is-open');
    const bodyEl = document.getElementById('detailModalBody');
    if (bodyEl) bodyEl.scrollTop = 0;
  };

  PLF.closeDetailModal = function () {
    document.getElementById('detailModal')?.classList.remove('is-open');
  };

  PLF.setDetailPres = function (presId) {
    PLF.state.detailPres = presId;
    PLF.renderDetailModal();
  };

  PLF.setDetailSize = function (sizeId) {
    const sizeObj = PLF.getSizeById(sizeId);
    if (!sizeObj || !sizeObj.available) return;
    PLF.state.detailSizeId = sizeObj.id;
    PLF.renderDetailModal();
  };

  PLF.setDetailBottle = function (bottleId) {
    const bottleObj = PLF.getBottleById(bottleId);
    if (!bottleObj || !bottleObj.available) return;
    PLF.state.detailBottleId = bottleObj.id;
    PLF.renderDetailModal();
  };

  PLF.toggleDetailExtra = function (key) {
    if (key === 'fero') PLF.state.detailFero = !PLF.state.detailFero;
    if (key === 'df') PLF.state.detailDf = !PLF.state.detailDf;
    PLF.renderDetailModal();
  };

  PLF.stepDetailQty = function (delta) {
    PLF.state.detailQty = Math.max(1, PLF.state.detailQty + delta);
    PLF.renderDetailModal();
  };

  PLF.buyNowFromDetail = function () {
    const st = PLF.state;
    const frag = PLF.FRAGRANCES.find((f) => f.id === st.detailId);
    if (!frag) return;
    PLF.addToCart(st.detailId, st.detailPres, st.detailFero, st.detailDf, st.detailQty, false, st.detailSizeId, st.detailBottleId);
    PLF.closeDetailModal();
    PLF.openCartDrawer();
  };

  PLF.renderDetailModal = function () {
    const st = PLF.state;
    const frag = PLF.FRAGRANCES.find((f) => f.id === st.detailId);
    if (!frag) return;

    let activeSize = PLF.getSizeById(st.detailSizeId);
    if (!activeSize && PLF.SIZES.length > 0) {
      activeSize = PLF.getDefaultSize();
      st.detailSizeId = activeSize ? activeSize.id : '';
    }

    let activeBottle = PLF.getBottleById(st.detailBottleId);
    if (!activeBottle && PLF.BOTTLES.length > 0) {
      activeBottle = PLF.getDefaultBottle();
      st.detailBottleId = activeBottle ? activeBottle.id : '';
    }

    const sizeLabel = activeSize ? activeSize.label : '30 ml';
    const pres = PLF.PRESENTATIONS[st.detailPres];
    const fam = PLF.FAMILIES.find((x) => x.id === frag.family);
    const famLabel = fam ? fam.singular : frag.family;
    const genderLabel = getGenderDisplayLabel(frag.gender);

    const extraitUnitUSD = PLF.getPresentationPriceUSD('extrait', activeSize ? activeSize.id : null);
    const essentielUnitUSD = PLF.getPresentationPriceUSD('essentiel', activeSize ? activeSize.id : null);
    const price = PLF.getUnitPrice(
      st.detailPres,
      st.detailFero,
      st.detailDf,
      activeSize ? activeSize.id : null,
      activeBottle ? activeBottle.id : null
    );
    const totalUSD = price.totalUSD * st.detailQty;
    const durationTxt = st.detailDf ? pres.boostedDuration : pres.baseDuration;
    const estelaTxt = st.detailDf ? 'Muy alta' : (st.detailPres === 'extrait' ? 'Alta' : 'Moderada');
    const showTendencia = frag.tendencia && frag.tendencia.toLowerCase() !== frag.name.toLowerCase();

    const crumbEl = document.getElementById('detailBreadcrumb');
    if (crumbEl) {
      crumbEl.innerHTML = `
        <span>Tienda</span>
        ${frag.categoryName ? `<span class="pdp-breadcrumb-sep">/</span><span>${PLF.escapeHtml(frag.categoryName)}</span>` : ''}
        <span class="pdp-breadcrumb-sep">/</span>
        <span class="pdp-breadcrumb-code">${PLF.escapeHtml(frag.code || frag.name)}</span>
      `;
    }

    let sizesHTML = '';
    if (PLF.SIZES.length > 0) {
      const availSizes = PLF.SIZES.filter((s) => s.available);
      const hasUnavailable = PLF.SIZES.some((s) => !s.available);
      const hintText = hasUnavailable && availSizes.length === 1
        ? `Por el momento solo disponible en ${availSizes[0].label} (los demás tamaños llegarán pronto).`
        : (hasUnavailable ? 'Los tamaños atenuados no están disponibles temporalmente.' : '');

      sizesHTML = `
        <div class="pdp-section-block">
          <h4 class="pdp-section-label">Tamaño</h4>
          <div class="pdp-size-row" role="radiogroup" aria-label="Tamaño del perfume">
            ${PLF.SIZES.map((s) => {
              const selected = activeSize && activeSize.id === s.id;
              const cls = `pdp-size-pill ${selected ? 'is-selected' : ''} ${!s.available ? 'is-unavailable' : ''}`;
              return `
                <button
                  type="button"
                  class="${cls}"
                  ${!s.available ? 'disabled title="Próximamente"' : ''}
                  aria-pressed="${selected ? 'true' : 'false'}"
                  onclick="PLF.setDetailSize('${PLF.escapeHtml(s.id)}')"
                >${PLF.escapeHtml(s.label)}</button>
              `;
            }).join('')}
          </div>
          ${hintText ? `<p class="pdp-size-hint">${PLF.escapeHtml(hintText)}</p>` : ''}
        </div>
      `;
    } else {
      sizesHTML = `
        <div class="pdp-section-block">
          <h4 class="pdp-section-label">Tamaño</h4>
          <div class="pdp-size-row">
            <span class="pdp-size-pill is-selected">30 ml</span>
          </div>
        </div>
      `;
    }

    const bottlesHTML = PLF.BOTTLES.length > 0 ? `
      <div class="pdp-section-block">
        <div class="pdp-bottle-header">
          <h4 class="pdp-section-label">Color del frasco</h4>
          ${activeBottle ? `<span class="pdp-bottle-selected-name">· ${PLF.escapeHtml(activeBottle.name)}${activeBottle.extraPrice > 0 ? ` (+${PLF.fmtActive(activeBottle.extraPrice)})` : ''}</span>` : ''}
        </div>
        <div class="pdp-bottles-grid" role="radiogroup" aria-label="Color del frasco">
          ${PLF.BOTTLES.map((b) => {
            const selected = activeBottle && activeBottle.id === b.id;
            const cls = `pdp-bottle-card ${selected ? 'is-selected' : ''} ${!b.available ? 'is-unavailable' : ''}`;
            return `
              <button
                type="button"
                class="${cls}"
                ${!b.available ? 'disabled title="No disponible"' : ''}
                aria-pressed="${selected ? 'true' : 'false'}"
                onclick="PLF.setDetailBottle('${PLF.escapeHtml(b.id)}')"
              >
                <span class="pdp-bottle-thumb">${PLF.getBottleThumbHTML(b)}</span>
                <span class="pdp-bottle-name">${PLF.escapeHtml(b.name)}</span>
                ${!b.available ? '<span class="pdp-bottle-soldout">Pronto</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const related = getRelatedFragrances(frag, 4);
    const relatedHTML = related.length > 0 ? `
      <div class="pdp-related-section">
        <p class="pdp-related-eyebrow">Sigue explorando</p>
        <h3 class="pdp-related-heading">También te puede interesar</h3>
        <p class="pdp-related-sublabel">Perfumes de la misma familia</p>
        <div class="pdp-related-grid">
          ${related.map((r) => {
            const rFam = PLF.FAMILIES.find((x) => x.id === r.family);
            const rFamTag = rFam ? rFam.singular : r.family;
            const defSz = PLF.getDefaultSize();
            const defSzLabel = defSz ? defSz.label : '30 ml';
            return `
              <article class="pdp-related-card" onclick="PLF.openDetailModal('${PLF.escapeHtml(r.id)}')">
                <div class="pdp-related-visual">
                  ${PLF.getBottleSVG(r, 'extrait', 'related', false, false, { sizeLabel: defSzLabel })}
                </div>
                <div class="pdp-related-info">
                  <div>
                    ${r.code ? `<div class="pdp-related-code">${PLF.escapeHtml(r.code)}</div>` : ''}
                    <h4 class="pdp-related-name">${PLF.escapeHtml(r.name)}</h4>
                    <span class="card-family-pill" style="font-size:7.5px; padding:3px 7px;">${PLF.escapeHtml(rFamTag)}</span>
                    <div class="card-stars" style="margin-top:6px;">
                      ${PLF.getCardStarsSVG(r.fixBase, 11)}
                    </div>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:7px;">
                    <div class="pdp-related-price">
                      ${PLF.fmtActive(PLF.getPresentationPriceUSD('extrait'))}
                      <span>${PLF.escapeHtml(defSzLabel)}</span>
                    </div>
                    <button type="button" class="pdp-related-btn" onclick="event.stopPropagation(); PLF.openDetailModal('${PLF.escapeHtml(r.id)}')">Ver perfume</button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const bodyEl = document.getElementById('detailModalBody');
    if (!bodyEl) return;
    const prevScrollTop = bodyEl.scrollTop;

    bodyEl.innerHTML = `
      <div class="pdp-top-section">
        <div class="pdp-main-grid">
          <div class="pdp-gallery-card ${st.detailFero || st.detailDf ? 'is-boosted' : ''}">
            <span class="pdp-corner-label is-left">${PLF.escapeHtml(famLabel)}</span>
            <span class="pdp-corner-label is-right">${PLF.escapeHtml(genderLabel)}</span>
            <div class="pdp-bottle-wrap">
              ${PLF.getBottleSVG(frag, st.detailPres, 'pdp', st.detailFero, st.detailDf, { sizeLabel, bottle: activeBottle })}
            </div>
            ${(st.detailFero || st.detailDf || activeBottle) ? `
              <div class="pdp-gallery-badges">
                ${activeBottle ? `<span class="meta-pill">Frasco ${PLF.escapeHtml(activeBottle.name)}</span>` : ''}
                ${st.detailFero ? '<span class="badge-roble">+ Feromonas</span>' : ''}
                ${st.detailDf ? '<span class="badge-roble">+ Doble Fijación</span>' : ''}
              </div>
            ` : ''}
          </div>

          <div class="pdp-info-col">
            <div class="pdp-analogy-line">
              <div class="pdp-analogy-brand">
                <span class="pdp-analogy-brand-main">LA FÓRMULA</span>
                <span class="pdp-analogy-brand-sub">Tendencia olfativa a:</span>
              </div>
              ${frag.code ? `<span class="frag-code-pill">${PLF.escapeHtml(frag.code)}</span>` : ''}
            </div>

            <h2 class="pdp-title">${PLF.escapeHtml(frag.name)}</h2>
            ${showTendencia ? `<p class="pdp-tendencia-sub">${PLF.escapeHtml(frag.tendencia)}</p>` : ''}

            <div class="pdp-price-stars-row">
              <div>
                <div class="pdp-price-main">
                  <span>${PLF.fmtActive(price.totalUSD)}</span>
                  <span class="pdp-price-unit">c/u</span>
                </div>
                <div class="pdp-price-alt">${PLF.fmtAlt(price.totalUSD)} · ${pres.name} · ${PLF.escapeHtml(sizeLabel)}</div>
              </div>
              <div class="pdp-stars-wrap">
                <div class="pdp-stars-row" aria-label="Fijación ${Math.max(1, Math.min(5, Math.round(Number(frag.fixBase) || 5)))} de 5">
                  ${PLF.getCardStarsSVG(frag.fixBase, 14)}
                </div>
                <span class="pdp-perf-meta">Estela ${estelaTxt} · ${durationTxt}</span>
              </div>
            </div>

            <div class="pdp-section-block">
              <h4 class="pdp-section-label">Sobre este perfume</h4>
              <p class="pdp-about-text">${PLF.escapeHtml(buildAboutParagraph(frag, fam))}</p>
            </div>

            <div class="pdp-section-block">
              <h4 class="pdp-section-label">Notas</h4>
              <div class="pdp-notes-chips">
                ${buildNotesChipsHTML(frag)}
              </div>
            </div>

            <div class="pdp-section-block">
              <h4 class="pdp-section-label">Presentación</h4>
              <div class="pdp-pres-row">
                <button type="button" class="pdp-pres-pill ${st.detailPres === 'extrait' ? 'is-selected' : ''}" onclick="PLF.setDetailPres('extrait')">
                  <span class="pdp-pres-pill-title">Extrait · ${PLF.fmtActive(extraitUnitUSD)}</span>
                  <span class="pdp-pres-pill-sub">Duración 6–8 h</span>
                </button>
                <button type="button" class="pdp-pres-pill ${st.detailPres === 'essentiel' ? 'is-selected' : ''}" onclick="PLF.setDetailPres('essentiel')">
                  <span class="pdp-pres-pill-title">Essentiel · ${PLF.fmtActive(essentielUnitUSD)}</span>
                  <span class="pdp-pres-pill-sub">Frescura 2–4 h</span>
                </button>
              </div>
            </div>

            ${sizesHTML}
            ${bottlesHTML}

            <div class="pdp-section-block">
              <h4 class="pdp-section-label">Personaliza tu fórmula (Opcional)</h4>
              <div class="pdp-extras-grid">
                <button type="button" class="pdp-extra-tile ${st.detailFero ? 'is-checked' : ''}" role="checkbox" aria-checked="${st.detailFero}" onclick="PLF.toggleDetailExtra('fero')">
                  <span class="pdp-extra-check">${st.detailFero ? '<svg class="icon-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}</span>
                  <div>
                    <div class="pdp-extra-title">${PLF.EXTRAS.feromonas.name}</div>
                    <div class="pdp-extra-price">+${PLF.fmtActive(PLF.EXTRAS.feromonas.priceUSD)}</div>
                  </div>
                </button>
                <button type="button" class="pdp-extra-tile ${st.detailDf ? 'is-checked' : ''}" role="checkbox" aria-checked="${st.detailDf}" onclick="PLF.toggleDetailExtra('df')">
                  <span class="pdp-extra-check">${st.detailDf ? '<svg class="icon-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}</span>
                  <div>
                    <div class="pdp-extra-title">${PLF.EXTRAS.dobleFijacion.name}</div>
                    <div class="pdp-extra-price">+${PLF.fmtActive(PLF.EXTRAS.dobleFijacion.priceUSD)}</div>
                  </div>
                </button>
              </div>
              ${price.isCombo ? `
                <div class="combo-notice" style="margin-bottom:0; margin-top:2px;">
                  <span>Combo aplicado (+${PLF.fmtUSD(PLF.EXTRAS.comboUSD)}${PLF.EXTRAS.savingsUSD > 0 ? ` · Ahorras ${PLF.fmtUSD(PLF.EXTRAS.savingsUSD)}` : ''})</span>
                </div>
              ` : ''}
            </div>

            ${(st.detailQty > 1 || price.extrasUSD > 0 || price.bottleExtraUSD > 0) ? `
              <div class="pdp-subtotal-line">
                <span>Subtotal (${st.detailQty} ${st.detailQty === 1 ? 'frasco' : 'frascos'})</span>
                <strong>${PLF.fmtActive(totalUSD)} <span style="font-size:10px; font-weight:700; color:var(--muted);">(${PLF.fmtAlt(totalUSD)})</span></strong>
              </div>
            ` : ''}

            <div class="pdp-actions-row">
              <div class="pdp-qty-stepper">
                <button type="button" class="qty-btn" onclick="PLF.stepDetailQty(-1)" aria-label="Restar">-</button>
                <span class="qty-num">${st.detailQty}</span>
                <button type="button" class="qty-btn" onclick="PLF.stepDetailQty(1)" aria-label="Sumar">+</button>
              </div>
              <button type="button" class="pdp-btn-cart" onclick="PLF.addDetailToCart()">
                <span>Agregar al carrito</span>
              </button>
              <button type="button" class="pdp-btn-buy" onclick="PLF.buyNowFromDetail()">
                <span>Comprar ahora</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      ${relatedHTML}
    `;
    bodyEl.scrollTop = prevScrollTop;
  };

  // ---------------------------------------------------------------------------
  // 7. MODAL TEST OLFATIVO ("TU PERFUME IDEAL")
  // ---------------------------------------------------------------------------
  PLF.openTestModal = function () {
    const st = PLF.state;
    if (st.dbStatus === 'loading') {
      PLF.showToast('Cargando fragancias...');
      return;
    }
    if (PLF.FRAGRANCES.length === 0) {
      PLF.showToast('Aún no hay fragancias activas para el test');
      return;
    }
    PLF.closeDetailModal();
    PLF.closeDuoModal();
    PLF.closeBcvModal();
    PLF.closeCartDrawer();
    st.testOpen = true;
    st.testStep = 1;
    st.testAnswers = { gender: null, occasion: null, family: null, presence: null };
    st.testResults = [];
    PLF.renderTestModal();
    document.getElementById('testModal')?.classList.add('is-open');
  };

  PLF.closeTestModal = function () {
    PLF.state.testOpen = false;
    document.getElementById('testModal')?.classList.remove('is-open');
  };

  PLF.testGoBack = function () {
    if (PLF.state.testStep > 1) {
      PLF.state.testStep -= 1;
      PLF.renderTestModal();
    }
  };

  PLF.pickTestAnswer = function (field, value) {
    PLF.state.testAnswers[field] = value;
    if (PLF.state.testStep < 4) {
      PLF.state.testStep += 1;
      PLF.renderTestModal();
    } else {
      calculateTestMatches();
      PLF.state.testStep = 5;
      PLF.renderTestModal();
    }
  };

  function calculateTestMatches() {
    const st = PLF.state;
    const { gender, occasion, family, presence } = st.testAnswers;

    if (presence === 'ligero') {
      st.testRecPres = 'essentiel'; st.testRecFero = false; st.testRecDf = false;
    } else if (presence === 'equilibrado') {
      st.testRecPres = 'extrait'; st.testRecFero = false; st.testRecDf = false;
    } else if (presence === 'potencia') {
      st.testRecPres = 'extrait'; st.testRecFero = false; st.testRecDf = true;
    } else {
      st.testRecPres = 'extrait'; st.testRecFero = true; st.testRecDf = false;
    }

    const filtered = PLF.FRAGRANCES.filter((f) => {
      if (gender === 'Caballero') return f.gender === 'Caballero' || f.gender === 'Unisex';
      if (gender === 'Dama') return f.gender === 'Dama' || f.gender === 'Unisex';
      return true;
    });

    const pool = filtered.length > 0 ? filtered : PLF.FRAGRANCES;

    const scored = pool.map((f) => {
      let score = 0;
      if (f.family === family) score += 4;
      else if (f.secondaryFamily === family) score += 2;
      if (Array.isArray(f.occasions) && f.occasions.includes(occasion)) score += 3;
      if (presence === 'ligero' && f.intensity === 'baja') score += 2;
      else if (presence === 'equilibrado' && f.intensity === 'media') score += 2;
      else if ((presence === 'potencia' || presence === 'seductor') && f.intensity === 'alta') score += 2;
      return { frag: f, score };
    });

    scored.sort((a, b) => b.score - a.score || b.frag.fixBase - a.frag.fixBase);
    st.testResults = scored.slice(0, 3).map((x) => x.frag);
  }

  PLF.setTestRecPres = function (presId) {
    PLF.state.testRecPres = presId;
    PLF.renderTestModal();
  };

  PLF.toggleTestRecExtra = function (key) {
    if (key === 'fero') PLF.state.testRecFero = !PLF.state.testRecFero;
    if (key === 'df') PLF.state.testRecDf = !PLF.state.testRecDf;
    PLF.renderTestModal();
  };

  PLF.addTestWinnerToCart = function () {
    const st = PLF.state;
    const winner = st.testResults[0];
    if (!winner) return;
    PLF.addToCart(winner.id, st.testRecPres, st.testRecFero, st.testRecDf, 1, true);
    PLF.closeTestModal();
    PLF.showToast(`${winner.name} agregado al carrito`, 'Ver carrito', () => PLF.openCartDrawer());
  };

  PLF.shareTestLink = function () {
    const u = new URL(window.location.href);
    u.searchParams.set('test', '1');
    PLF.copyToClipboard(u.toString(), 'Enlace del test copiado');
  };

  PLF.renderTestModal = function () {
    const st = PLF.state;
    const backBtn = document.getElementById('testBackBtn');
    const sub = document.getElementById('testStepSubtitle');
    const fill = document.getElementById('testProgressFill');
    const body = document.getElementById('testModalBody');
    if (!body) return;

    if (backBtn) backBtn.style.visibility = st.testStep > 1 ? 'visible' : 'hidden';
    if (sub) sub.textContent = st.testStep <= 4 ? `Paso ${st.testStep} de 4` : 'Tu resultado personalizado';
    if (fill) fill.style.width = `${st.testStep <= 4 ? st.testStep * 25 : 100}%`;

    if (st.testStep === 1) {
      body.innerHTML = `
        <h2 class="quiz-q-title">¿Para quién es el perfume?</h2>
        <p class="quiz-q-sub">Filtraremos las fragancias ideales según tu preferencia.</p>
        <div class="quiz-grid">
          <button type="button" class="quiz-choice ${st.testAnswers.gender === 'Caballero' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('gender','Caballero')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="14" r="5"></circle><path d="M19 5l-5.4 5.4M15 5h4v4"></path></svg></div>
            <div><p class="quiz-choice-title">Caballero</p><p class="quiz-choice-desc">Aromas masculinos y opciones unisex.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.gender === 'Dama' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('gender','Dama')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"></circle><path d="M12 14v7M9 18h6"></path></svg></div>
            <div><p class="quiz-choice-title">Dama</p><p class="quiz-choice-desc">Aromas femeninos y opciones unisex.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.gender === 'Unisex' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('gender','Unisex')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"></path></svg></div>
            <div><p class="quiz-choice-title">Unisex o indistinto</p><p class="quiz-choice-desc">Explora toda la colección sin límites.</p></div>
          </button>
        </div>
      `;
      return;
    }

    if (st.testStep === 2) {
      body.innerHTML = `
        <h2 class="quiz-q-title">¿En qué momento lo usarás más?</h2>
        <p class="quiz-q-sub">Elegiremos el perfil olfativo ideal para tu rutina.</p>
        <div class="quiz-grid is-two-col">
          <button type="button" class="quiz-choice ${st.testAnswers.occasion === 'diario' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('occasion','diario')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"></path></svg></div>
            <div><p class="quiz-choice-title">Día a día y calor</p><p class="quiz-choice-desc">Fresco y cómodo.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.occasion === 'trabajo' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('occasion','trabajo')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"></rect><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></div>
            <div><p class="quiz-choice-title">Trabajo o estudios</p><p class="quiz-choice-desc">Pulcro y profesional.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.occasion === 'noche' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('occasion','noche')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg></div>
            <div><p class="quiz-choice-title">Salidas nocturnas</p><p class="quiz-choice-desc">Cálido y llamativo.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.occasion === 'eventos' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('occasion','eventos')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></div>
            <div><p class="quiz-choice-title">Eventos especiales</p><p class="quiz-choice-desc">Elegante y memorable.</p></div>
          </button>
        </div>
      `;
      return;
    }

    if (st.testStep === 3) {
      body.innerHTML = `
        <h2 class="quiz-q-title">¿Qué familia de aromas te atrae más?</h2>
        <p class="quiz-q-sub">Selecciona el estilo que más va con tu personalidad.</p>
        <div class="quiz-grid is-two-col">
          <button type="button" class="quiz-choice ${st.testAnswers.family === 'fresco' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('family','fresco')">
            <div class="quiz-choice-icon">${PLF.getFamilyIconSVG('fresco', 24)}</div>
            <div><p class="quiz-choice-title">Fresco</p><p class="quiz-choice-desc">Limpio, marino y vibrante.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.family === 'dulce' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('family','dulce')">
            <div class="quiz-choice-icon">${PLF.getFamilyIconSVG('dulce', 24)}</div>
            <div><p class="quiz-choice-title">Dulce</p><p class="quiz-choice-desc">Vainilla, praliné y calidez.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.family === 'amaderado' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('family','amaderado')">
            <div class="quiz-choice-icon">${PLF.getFamilyIconSVG('amaderado', 24)}</div>
            <div><p class="quiz-choice-title">Amaderado</p><p class="quiz-choice-desc">Cedro, cuero y carácter.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.family === 'floral' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('family','floral')">
            <div class="quiz-choice-icon">${PLF.getFamilyIconSVG('floral', 24)}</div>
            <div><p class="quiz-choice-title">Floral</p><p class="quiz-choice-desc">Peonía, azahar y delicadeza.</p></div>
          </button>
        </div>
      `;
      return;
    }

    if (st.testStep === 4) {
      body.innerHTML = `
        <h2 class="quiz-q-title">¿Qué presencia quieres dejar?</h2>
        <p class="quiz-q-sub">Ajustaremos la presentación y personalización ideal para ti.</p>
        <div class="quiz-grid is-two-col">
          <button type="button" class="quiz-choice ${st.testAnswers.presence === 'ligero' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('presence','ligero')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"></path></svg></div>
            <div><p class="quiz-choice-title">Ligero y discreto</p><p class="quiz-choice-desc">Ideal en Essentiel para uso diario.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.presence === 'equilibrado' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('presence','equilibrado')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15 15"></polyline></svg></div>
            <div><p class="quiz-choice-title">Equilibrado</p><p class="quiz-choice-desc">Extrait con gran presencia todo el día.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.presence === 'potencia' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('presence','potencia')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg></div>
            <div><p class="quiz-choice-title">Máxima potencia</p><p class="quiz-choice-desc">Extrait potenciado con Doble Fijación.</p></div>
          </button>
          <button type="button" class="quiz-choice ${st.testAnswers.presence === 'seductor' ? 'is-selected' : ''}" onclick="PLF.pickTestAnswer('presence','seductor')">
            <div class="quiz-choice-icon"><svg class="icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg></div>
            <div><p class="quiz-choice-title">Seductor para citas</p><p class="quiz-choice-desc">Extrait con Refuerzo Feromonas.</p></div>
          </button>
        </div>
      `;
      return;
    }

    const winner = st.testResults[0];
    const runners = st.testResults.slice(1, 3);
    if (!winner) return;

    const price = PLF.getUnitPrice(st.testRecPres, st.testRecFero, st.testRecDf);
    const presObj = PLF.PRESENTATIONS[st.testRecPres];

    body.innerHTML = `
      <div class="winner-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="badge-turquesa" style="background:var(--brand-deep); color:#fff;">Tu Perfume Ideal #1</span>
          <span class="meta-pill">${PLF.escapeHtml(winner.gender)}</span>
        </div>

        <div class="winner-hero">
          ${PLF.getBottleSVG(winner, st.testRecPres, 'quiz', st.testRecFero, st.testRecDf)}
          <div style="flex:1; min-width:0;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
              <span class="analogy-kicker">Tendencia olfativa a:</span>
              ${winner.code ? `<span class="frag-code-pill">${PLF.escapeHtml(winner.code)}</span>` : ''}
            </div>
            <h3 style="margin:0 0 3px 0; font-family:var(--font-sans); font-size:22px; text-transform:uppercase;">${PLF.escapeHtml(winner.name)}</h3>
            ${winner.tendencia && winner.tendencia.toLowerCase() !== winner.name.toLowerCase() ? `<p style="margin:0 0 4px 0; font-size:10.5px; font-weight:700; color:var(--brand-deep);">${PLF.escapeHtml(winner.tendencia)}</p>` : ''}
            <p style="margin:0 0 6px 0; font-size:10px; color:var(--muted);">${PLF.escapeHtml(winner.shortNotes)}</p>
            <span class="badge-turquesa">${presObj.subtitle}</span>
          </div>
        </div>

        <p class="winner-reason">Te recomendamos <strong>${PLF.escapeHtml(winner.name)}</strong> en <strong>${presObj.name}</strong> porque ${PLF.escapeHtml(winner.reason)}.</p>

        <span class="field-label">Ajusta presentación o extras si deseas</span>
        <div class="edition-grid" style="margin-bottom:10px;">
          <button type="button" class="edition-opt ${st.testRecPres === 'extrait' ? 'is-selected' : ''}" onclick="PLF.setTestRecPres('extrait')">
            <div class="edition-top"><span class="edition-name">Extrait</span><span class="radio-circle"><span class="radio-inner"></span></span></div>
            <div class="edition-price">${PLF.fmtActive(PLF.getPresentationPriceUSD('extrait'))}</div>
          </button>
          <button type="button" class="edition-opt ${st.testRecPres === 'essentiel' ? 'is-selected' : ''}" onclick="PLF.setTestRecPres('essentiel')">
            <div class="edition-top"><span class="edition-name">Essentiel</span><span class="radio-circle"><span class="radio-inner"></span></span></div>
            <div class="edition-price">${PLF.fmtActive(PLF.getPresentationPriceUSD('essentiel'))}</div>
          </button>
        </div>

        <div class="addons-list">
          <button type="button" class="addon-opt ${st.testRecFero ? 'is-checked' : ''}" onclick="PLF.toggleTestRecExtra('fero')">
            <span class="check-box">${st.testRecFero ? '<svg class="icon-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}</span>
            <div class="addon-body">
              <div class="addon-head"><span class="addon-name">${PLF.EXTRAS.feromonas.name}</span><span class="addon-price-main">+${PLF.fmtActive(PLF.EXTRAS.feromonas.priceUSD)}</span></div>
            </div>
          </button>
          <button type="button" class="addon-opt ${st.testRecDf ? 'is-checked' : ''}" onclick="PLF.toggleTestRecExtra('df')">
            <span class="check-box">${st.testRecDf ? '<svg class="icon-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}</span>
            <div class="addon-body">
              <div class="addon-head"><span class="addon-name">${PLF.EXTRAS.dobleFijacion.name}</span><span class="addon-price-main">+${PLF.fmtActive(PLF.EXTRAS.dobleFijacion.priceUSD)}</span></div>
            </div>
          </button>
        </div>

        ${price.isCombo ? `
          <div class="combo-notice">
            <span>Combo Personalizado aplicado (+${PLF.fmtUSD(PLF.EXTRAS.comboUSD)}${PLF.EXTRAS.savingsUSD > 0 ? ` · Ahorras ${PLF.fmtUSD(PLF.EXTRAS.savingsUSD)}` : ''})</span>
          </div>
        ` : ''}

        <button type="button" class="btn-primary is-full" onclick="PLF.addTestWinnerToCart()">
          Agregar al carrito · ${PLF.fmtActive(price.totalUSD)} (${PLF.fmtAlt(price.totalUSD)})
        </button>
      </div>

      ${runners.length > 0 ? `
        <span class="field-label">Otras opciones para ti</span>
        <div class="runner-grid">
          ${runners.map((r) => `
            <div class="runner-card">
              ${PLF.getBottleSVG(r, st.testRecPres, 'runner')}
              ${r.code ? `<span class="frag-code-pill" style="margin-top:6px;">${PLF.escapeHtml(r.code)}</span>` : ''}
              <h4 class="runner-name">${PLF.escapeHtml(r.name)}</h4>
              <p class="runner-meta">${PLF.escapeHtml(r.tendencia || r.gender)}</p>
              <div class="runner-actions">
                <button type="button" class="runner-btn" onclick="PLF.closeTestModal(); PLF.openDetailModal('${PLF.escapeHtml(r.id)}', '${st.testRecPres}')">Ver</button>
                <button type="button" class="runner-btn is-primary" onclick="PLF.addToCart('${PLF.escapeHtml(r.id)}','${st.testRecPres}',false,false,1,true); PLF.showToast('${PLF.escapeHtml(r.name)} agregado');">Agregar</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <button type="button" class="btn-secondary is-full" onclick="PLF.openTestModal()">Repetir test</button>
        <button type="button" class="btn-secondary is-full" onclick="PLF.shareTestLink()">Compartir test</button>
      </div>
    `;
  };

  // ---------------------------------------------------------------------------
  // 8. DRAWER DEL CARRITO, WHATSAPP Y ORDERS
  // ---------------------------------------------------------------------------
  PLF.openCartDrawer = function () {
    PLF.closeDetailModal();
    PLF.closeDuoModal();
    PLF.closeBcvModal();
    if (PLF.state.testOpen) PLF.closeTestModal();
    PLF.state.cartOpen = true;
    PLF.renderCartDrawer();
    document.getElementById('cartDrawer')?.classList.add('is-open');
  };

  PLF.closeCartDrawer = function () {
    PLF.state.cartOpen = false;
    document.getElementById('cartDrawer')?.classList.remove('is-open');
  };

  PLF.addToCart = function (fragId, presId, fero, df, qty = 1, fromTest = false, sizeId = null, bottleId = null) {
    const sizeObj = PLF.getSizeById(sizeId) || PLF.getDefaultSize();
    const bottleObj = PLF.getBottleById(bottleId) || PLF.getDefaultBottle();
    const finalSizeId = sizeObj ? sizeObj.id : '';
    const finalSizeLabel = sizeObj ? sizeObj.label : '30 ml';
    const finalBottleId = bottleObj ? bottleObj.id : '';
    const finalBottleName = bottleObj ? bottleObj.name : '';

    const key = `${fragId}|${presId}|${finalSizeId || finalSizeLabel}|${finalBottleId}|${fero ? 1 : 0}|${df ? 1 : 0}`;
    const existing = PLF.state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += qty;
      if (fromTest) existing.fromTest = true;
    } else {
      PLF.state.cart.push({
        key,
        fragId,
        presId,
        sizeId: finalSizeId,
        sizeLabel: finalSizeLabel,
        bottleId: finalBottleId,
        bottleName: finalBottleName,
        fero,
        df,
        qty,
        fromTest,
      });
    }
    PLF.saveCart();
    PLF.updateCartBadge();
    if (PLF.state.cartOpen) PLF.renderCartDrawer();
  };

  PLF.addDetailToCart = function () {
    const st = PLF.state;
    const frag = PLF.FRAGRANCES.find((f) => f.id === st.detailId);
    if (!frag) return;
    PLF.addToCart(st.detailId, st.detailPres, st.detailFero, st.detailDf, st.detailQty, false, st.detailSizeId, st.detailBottleId);
    PLF.closeDetailModal();
    PLF.showToast(`${st.detailQty}x ${frag.name} agregado`, 'Ver carrito', () => PLF.openCartDrawer());
  };

  PLF.stepCartItem = function (idx, delta) {
    if (!PLF.state.cart[idx]) return;
    PLF.state.cart[idx].qty += delta;
    if (PLF.state.cart[idx].qty <= 0) PLF.state.cart.splice(idx, 1);
    PLF.saveCart();
    PLF.updateCartBadge();
    PLF.renderCartDrawer();
  };

  PLF.removeCartItem = function (idx) {
    PLF.state.cart.splice(idx, 1);
    PLF.saveCart();
    PLF.updateCartBadge();
    PLF.renderCartDrawer();
  };

  PLF.updateCartBadge = function () {
    const count = PLF.state.cart.reduce((acc, i) => acc + i.qty, 0);
    const mobileBadge = document.getElementById('cartBadge');
    const deskBadge = document.getElementById('desktopCartBadge');
    if (mobileBadge) {
      mobileBadge.textContent = count;
      mobileBadge.classList.toggle('is-visible', count > 0);
    }
    if (deskBadge) deskBadge.textContent = count;
  };

  PLF.onCustomerNameChange = function (val) {
    PLF.state.customerName = val;
    PLF.saveCustomerName();
  };

  PLF.getCartTotals = function () {
    let totalUSD = 0;
    let totalSavings = 0;
    const itemsDetailed = [];

    PLF.state.cart.forEach((item) => {
      const frag = PLF.FRAGRANCES.find((f) => f.id === item.fragId);
      if (!frag) return;
      const pres = PLF.PRESENTATIONS[item.presId];
      const sizeObj = PLF.getSizeById(item.sizeId);
      const bottleObj = PLF.getBottleById(item.bottleId);
      const sizeLabel = (sizeObj && sizeObj.label) || item.sizeLabel || '30 ml';
      const bottleName = (bottleObj && bottleObj.name) || item.bottleName || '';
      const p = PLF.getUnitPrice(item.presId, item.fero, item.df, item.sizeId, item.bottleId);
      const lineUSD = Number((p.totalUSD * item.qty).toFixed(2));
      totalUSD += lineUSD;
      totalSavings += Number((p.savingsUSD * item.qty).toFixed(2));

      itemsDetailed.push({
        slug: frag.id,
        code: frag.code || '',
        name: frag.name,
        tendencia: frag.tendencia || '',
        presentation: pres.name,
        size: sizeLabel,
        bottle_color: bottleName,
        qty: item.qty,
        feromonas: Boolean(item.fero),
        doble_fijacion: Boolean(item.df),
        is_combo: Boolean(p.isCombo),
        from_test: Boolean(item.fromTest),
        unit_usd: Number(p.totalUSD.toFixed(2)),
        line_usd: lineUSD,
      });
    });

    return {
      totalUSD: Number(totalUSD.toFixed(2)),
      totalVES: PLF.state.bcvRate > 0 ? Number((totalUSD * PLF.state.bcvRate).toFixed(2)) : 0,
      totalSavings: Number(totalSavings.toFixed(2)),
      itemsDetailed,
    };
  };

  PLF.buildWhatsAppMsg = function (orderCode = '', packDiscount = 0) {
    const st = PLF.state;
    const intro = st.customerName.trim()
      ? `Hola ${st.storeName}, soy ${st.customerName.trim()} y deseo confirmar mi pedido:`
      : `Hola ${st.storeName}, deseo confirmar mi pedido:`;

    const lines = [intro];
    if (orderCode) lines.push(`Pedido: #${orderCode}`);
    lines.push('');

    let totalUSD = 0;
    let totalSavings = 0;

    st.cart.forEach((item) => {
      const frag = PLF.FRAGRANCES.find((f) => f.id === item.fragId);
      if (!frag) return;
      const pres = PLF.PRESENTATIONS[item.presId];
      const sizeObj = PLF.getSizeById(item.sizeId);
      const bottleObj = PLF.getBottleById(item.bottleId);
      const sizeLabel = (sizeObj && sizeObj.label) || item.sizeLabel || '30 ml';
      const bottleName = (bottleObj && bottleObj.name) || item.bottleName || '';
      const p = PLF.getUnitPrice(item.presId, item.fero, item.df, item.sizeId, item.bottleId);
      const lineUSD = p.totalUSD * item.qty;
      totalUSD += lineUSD;
      totalSavings += p.savingsUSD * item.qty;

      let extraTxt = '';
      if (item.fero && item.df) extraTxt = ` | Refuerzo Feromonas + Doble Fijación (Combo +${PLF.fmtUSD(PLF.EXTRAS.comboUSD)})`;
      else if (item.fero) extraTxt = ` | Refuerzo Feromonas (+${PLF.fmtUSD(PLF.EXTRAS.feromonas.priceUSD)})`;
      else if (item.df) extraTxt = ` | Doble Fijación (+${PLF.fmtUSD(PLF.EXTRAS.dobleFijacion.priceUSD)})`;

      const bottleTxt = bottleName ? ` · Frasco: ${bottleName}` : '';
      const codePrefix = frag.code ? `[${frag.code}] ` : '';
      const tendTxt = frag.tendencia && frag.tendencia.toLowerCase() !== frag.name.toLowerCase()
        ? ` — Tendencia: ${frag.tendencia}`
        : '';
      const testTxt = item.fromTest ? ' (Recomendado por Test Olfativo)' : '';
      lines.push(`- ${item.qty}x ${codePrefix}${frag.name}${tendTxt} (${pres.name} · ${sizeLabel}${bottleTxt}${extraTxt})${testTxt} — ${PLF.fmtUSD(lineUSD)} (${PLF.fmtVES(lineUSD)})`);
    });

    lines.push('');
    const netUSD = Math.max(0, Number((totalUSD - (packDiscount || 0)).toFixed(2)));
    if (totalSavings > 0) {
      lines.push(`Ahorro Combo Extras: -${PLF.fmtUSD(totalSavings)} (${PLF.fmtVES(totalSavings)})`);
    }
    if (packDiscount > 0) {
      lines.push(`Descuento Pack Dúo/Trío: -${PLF.fmtUSD(packDiscount)} (${PLF.fmtVES(packDiscount)})`);
    }
    if (st.referralCode) {
      lines.push(`Código Referido: ${st.referralCode}`);
    }
    lines.push(`Total USD: ${PLF.fmtUSD(netUSD)}`);
    if (st.bcvRate > 0) {
      lines.push(`Total Bs. (Tasa BCV ${PLF.fmtNumVE(st.bcvRate)}): ${PLF.fmtVES(netUSD)}`);
    }
    lines.push('');
    lines.push('Quedo atento para coordinar pago y entrega.');
    return lines.join('\n');
  };

  PLF.submitOrderAndOpenWhatsApp = async function () {
    const st = PLF.state;
    if (st.isSubmittingOrder || st.cart.length === 0) return;
    st.isSubmittingOrder = true;

    const btn = document.getElementById('waCheckoutBtn');
    const originalBtnHTML = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.style.opacity = '0.75';
      btn.innerHTML = '<span>Registrando pedido...</span>';
    }

    const orderCode = PLF.generateOrderCode();
    const summary = PLF.getCartTotals();
    const totalQty = st.cart.reduce((acc, i) => acc + i.qty, 0);
    const packDiscount = totalQty >= 3 ? (st.trioDiscountUSD || 0) : (totalQty === 2 ? (st.duoDiscountUSD || 0) : 0);
    const finalUSD = Math.max(0, Number((summary.totalUSD - packDiscount).toFixed(2)));
    const finalVES = st.bcvRate > 0 ? Number((finalUSD * st.bcvRate).toFixed(2)) : 0;

    const msg = PLF.buildWhatsAppMsg(orderCode, packDiscount);
    const cleanPhone = (PLF.COMPANY.phoneWhatsapp || st.whatsappNumber || '').replace(/[^0-9]/g, '');
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    const orderItemsPayloads = st.cart.map((item) => {
      const frag = PLF.FRAGRANCES.find((f) => f.id === item.fragId);
      if (!frag) return null;
      const sizeObj = PLF.getSizeById(item.sizeId) || PLF.getDefaultSize();
      const bottleObj = PLF.getBottleById(item.bottleId) || PLF.getDefaultBottle();
      const p = PLF.getUnitPrice(item.presId, item.fero, item.df, item.sizeId, item.bottleId);
      const lineUSD = Number((p.totalUSD * item.qty).toFixed(2));
      return {
        fragrance: frag.pbId || '',
        category: frag.categoryId || '',
        gender_snapshot: PLF.normalizeGender(frag.gender),
        family_snapshot: frag.familyLabel || frag.family || '',
        size: sizeObj ? sizeObj.id : '',
        bottle: bottleObj ? bottleObj.id : '',
        presentation: item.presId === 'essentiel' ? 'essentiel' : 'extrait',
        has_feromonas: Boolean(item.fero),
        has_doble_fijacion: Boolean(item.df),
        is_combo_extras: Boolean(p.isCombo),
        from_test: Boolean(item.fromTest),
        qty: Number(item.qty) || 1,
        unit_price_usd: Number(p.totalUSD.toFixed(2)),
        unit_cost_usd: 0,
        line_total_usd: lineUSD,
        line_profit_usd: 0,
        item_name_snapshot: `${frag.code ? `[${frag.code}] ` : ''}${frag.name}`,
      };
    }).filter(Boolean);

    const orderPayload = {
      order_code: orderCode,
      customer_name: st.customerName.trim() || 'Cliente WhatsApp',
      customer_phone: '',
      delivery_zone: '',
      referral_code: st.referralCode || '',
      sales_channel: st.referralCode ? 'referido' : 'web_whatsapp',
      payment_method: 'por_definir',
      currency_selected: st.currency,
      bcv_rate_snapshot: Number((st.bcvRate || 0).toFixed(2)),
      subtotal_usd: summary.totalUSD,
      discount_usd: Number((summary.totalSavings + packDiscount).toFixed(2)),
      shipping_usd: 0,
      total_usd: finalUSD,
      total_ves: finalVES,
      total_cost_usd: 0,
      gross_profit_usd: 0,
      items_summary: summary.itemsDetailed
        .map((i) => `${i.qty}x ${i.code ? `[${i.code}] ` : ''}${i.name} (${i.presentation} · ${i.size}${i.bottle_color ? ` · ${i.bottle_color}` : ''})`)
        .join(', '),
      status: 'nuevo',
      stock_deducted: false,
      notes: st.referralCode ? `Referido: ${st.referralCode}` : '',
    };

    const savedInDb = await PLF.createOrderWithItems(orderPayload, orderItemsPayloads);

    st.isSubmittingOrder = false;
    if (btn) {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.innerHTML = originalBtnHTML;
    }

    if (savedInDb) {
      PLF.showToast(`Pedido #${orderCode} registrado`);
    }

    const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!opened) window.location.href = waUrl;
  };

  PLF.renderCartDrawer = function () {
    const st = PLF.state;
    const titleEl = document.getElementById('cartDrawerTitle');
    const bodyEl = document.getElementById('cartDrawerBody');
    const footerEl = document.getElementById('cartDrawerFooter');
    if (!bodyEl || !footerEl) return;

    if (st.dbStatus === 'ready' && PLF.FRAGRANCES.length > 0) {
      const valid = st.cart.filter((item) => PLF.FRAGRANCES.some((f) => f.id === item.fragId));
      if (valid.length !== st.cart.length) {
        st.cart = valid;
        PLF.saveCart();
        PLF.updateCartBadge();
      }
    }

    const totalQty = st.cart.reduce((a, b) => a + b.qty, 0);
    if (titleEl) titleEl.textContent = totalQty > 0 ? `Tu Carrito (${totalQty})` : 'Tu Carrito';

    if (st.cart.length === 0) {
      footerEl.style.display = 'none';
      bodyEl.innerHTML = `
        <div class="empty-state" style="border:none; background:transparent; padding: 36px 12px;">
          <div class="empty-icon">
            <svg class="icon-svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 12.5H7L6 8Z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2"></path></svg>
          </div>
          <h3 class="empty-title">Tu carrito está vacío</h3>
          <p class="empty-text">Explora nuestra colección, arma un Dúo o descubre tu aroma ideal con el Test Olfativo.</p>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <a href="tienda.html" class="btn-primary is-full" onclick="PLF.closeCartDrawer()">Entrar a la tienda</a>
            <button type="button" class="btn-secondary is-full" onclick="PLF.openDuoModal('duo')">Armar Dúo (2 frascos)</button>
          </div>
        </div>
      `;
      return;
    }

    let grandUSD = 0;
    let totalSavings = 0;

    const itemsHTML = st.cart.map((item, idx) => {
      const frag = PLF.FRAGRANCES.find((f) => f.id === item.fragId);
      if (!frag) return '';
      const pres = PLF.PRESENTATIONS[item.presId];
      const sizeObj = PLF.getSizeById(item.sizeId);
      const bottleObj = PLF.getBottleById(item.bottleId);
      const sizeLabel = (sizeObj && sizeObj.label) || item.sizeLabel || '30 ml';
      const bottleName = (bottleObj && bottleObj.name) || item.bottleName || '';
      const p = PLF.getUnitPrice(item.presId, item.fero, item.df, item.sizeId, item.bottleId);
      const lineUSD = p.totalUSD * item.qty;
      grandUSD += lineUSD;
      totalSavings += p.savingsUSD * item.qty;

      return `
        <div class="cart-item">
          <div class="cart-item-top">
            <div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                ${frag.code ? `<span class="frag-code-pill">${PLF.escapeHtml(frag.code)}</span>` : ''}
                <strong style="font-size:12.5px; letter-spacing:0.04em;">${PLF.escapeHtml(frag.name)}</strong>
                <span class="badge-turquesa">${pres.name} · ${PLF.escapeHtml(sizeLabel)}</span>
              </div>
              ${frag.tendencia && frag.tendencia.toLowerCase() !== frag.name.toLowerCase() ? `<div style="font-size:10px; font-weight:300; color:var(--muted); margin-top:4px;">Tendencia: ${PLF.escapeHtml(frag.tendencia)}</div>` : ''}
              <div class="cart-chips">
                ${bottleName ? `<span class="cart-chip">Frasco: ${PLF.escapeHtml(bottleName)}</span>` : ''}
                ${item.fromTest ? '<span class="cart-chip is-turquesa">Test Olfativo</span>' : ''}
                ${item.fero ? '<span class="cart-chip">Feromonas</span>' : ''}
                ${item.df ? '<span class="cart-chip">Doble Fijación</span>' : ''}
                ${p.isCombo ? `<span class="cart-chip is-roble">Combo +${PLF.fmtUSD(PLF.EXTRAS.comboUSD)}</span>` : ''}
              </div>
            </div>
            <button type="button" class="cart-del-btn" onclick="PLF.removeCartItem(${idx})" aria-label="Eliminar">
              <svg class="icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path></svg>
            </button>
          </div>
          <div class="cart-item-bottom">
            <div>
              <div style="font-size:13px; font-weight:700; color:var(--brand-deep);">${PLF.fmtUSD(lineUSD)}</div>
              <div style="font-size:10px; font-weight:700; color:var(--muted);">${PLF.fmtVES(lineUSD)}</div>
            </div>
            <div class="qty-stepper" style="height:34px; width:88px;">
              <button type="button" class="qty-btn" style="width:24px; height:24px;" onclick="PLF.stepCartItem(${idx},-1)">-</button>
              <span class="qty-num">${item.qty}</span>
              <button type="button" class="qty-btn" style="width:24px; height:24px;" onclick="PLF.stepCartItem(${idx},1)">+</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    bodyEl.innerHTML = `
      ${itemsHTML}
      <div class="name-box">
        <label class="field-label" for="customerNameInput">Tu nombre (opcional)</label>
        <input id="customerNameInput" class="name-input" type="text" placeholder="Ej. María Gómez" value="${PLF.escapeHtml(st.customerName)}" oninput="PLF.onCustomerNameChange(this.value)" />
      </div>
    `;

    footerEl.style.display = 'block';
    footerEl.innerHTML = `
      ${totalSavings > 0 ? `
        <div class="summary-line">
          <span>Ahorro Combo Personalizado</span>
          <strong style="color:var(--roble-text);">-${PLF.fmtUSD(totalSavings)}</strong>
        </div>
      ` : ''}
      <div class="summary-line">
        <span>Total USD</span>
        <strong style="font-size:16px; color:var(--grafito);">${PLF.fmtUSD(grandUSD)}</strong>
      </div>
      <div class="summary-line" style="margin-bottom:12px;">
        <span>Total Bs. ${st.bcvRate > 0 ? `(BCV ${PLF.fmtNumVE(st.bcvRate)})` : ''}</span>
        <strong style="font-size:13.5px; color:var(--brand-deep);">${PLF.fmtVES(grandUSD)}</strong>
      </div>
      <button type="button" id="waCheckoutBtn" class="btn-primary is-full" style="margin-bottom:8px;" onclick="PLF.submitOrderAndOpenWhatsApp()">
        <svg class="icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
        <span>Enviar pedido por WhatsApp</span>
      </button>
      <button type="button" class="btn-secondary is-full" style="height:38px; font-size:9.5px;" onclick="PLF.copyToClipboard(PLF.buildWhatsAppMsg(), 'Resumen copiado')">Copiar resumen</button>
    `;
  };

  // ---------------------------------------------------------------------------
  // 9. UTILIDADES UI
  // ---------------------------------------------------------------------------
  PLF.handleBackdropClick = function (event, modalId) {
    if (event.target.id === modalId) {
      if (modalId === 'bcvModal') PLF.closeBcvModal();
      if (modalId === 'detailModal') PLF.closeDetailModal();
      if (modalId === 'duoModal') PLF.closeDuoModal();
      if (modalId === 'testModal') PLF.closeTestModal();
      if (modalId === 'cartDrawer') PLF.closeCartDrawer();
    }
  };

  PLF.copyToClipboard = function (text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      PLF.showToast(successMsg);
    } catch (e) {
      PLF.showToast('No se pudo copiar');
    }
    document.body.removeChild(ta);
  };

  PLF.showToast = function (msg, actionLabel = '', cb = null) {
    const bar = document.getElementById('toastBar');
    const btn = document.getElementById('toastActionBtn');
    const txt = document.getElementById('toastMsg');
    if (!bar || !txt) return;
    txt.textContent = msg;
    toastCallback = cb;

    if (btn) {
      if (actionLabel && cb) {
        btn.textContent = actionLabel;
        btn.classList.add('is-visible');
      } else {
        btn.classList.remove('is-visible');
      }
    }

    bar.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => bar.classList.remove('is-visible'), 3200);
  };

  PLF.triggerToastAction = function () {
    document.getElementById('toastBar')?.classList.remove('is-visible');
    if (typeof toastCallback === 'function') toastCallback();
  };
})(window.PLF);
