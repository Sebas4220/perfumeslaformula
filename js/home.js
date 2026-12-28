// =============================================================================
// HOME.JS · Controlador de Inicio v6.0 (Conectado 100% a PocketBase Relacional)
// =============================================================================
window.PLF = window.PLF || {};

(function (PLF) {
  let activeCategory = 'all';
  let activeGender = 'all';

  function renderBrandHero() {
    const heroBg = document.getElementById('heroCampaignBg');
    const titleEl = document.getElementById('heroTitle');
    const subEl = document.getElementById('heroSubtitle');
    const centerpieceEl = document.getElementById('heroBottleCenterpiece');
    const featuredCardHost = document.getElementById('heroFeaturedCardHost');

    const slide = (PLF.HERO_SLIDES && PLF.HERO_SLIDES[0]) || null;
    const hasCustomPhoto = Boolean(slide && slide.imageUrl);

    if (heroBg) {
      if (hasCustomPhoto) {
        heroBg.src = slide.imageUrl;
        heroBg.style.display = 'block';
      } else {
        heroBg.style.display = 'none';
      }
    }

    if (titleEl && slide && slide.title) titleEl.textContent = slide.title;
    if (subEl && slide && slide.desc) subEl.textContent = slide.desc;

    const spotFrag = (slide && slide.bottleId && PLF.FRAGRANCES.find((f) => f.id === slide.bottleId || f.pbId === slide.bottleId))
      || PLF.FRAGRANCES.find((f) => f.isFeatured)
      || PLF.FRAGRANCES[0]
      || { id: 'featured', name: 'LA FÓRMULA', code: 'CS001', family: 'amaderado', fixBase: 5, imageUrl: '' };

    const defSize = PLF.getDefaultSize();
    const sizeLbl = defSize ? defSize.label : '30 ml';
    const extUSD = PLF.getPresentationPriceUSD('extrait');

    if (centerpieceEl) {
      if (hasCustomPhoto) {
        centerpieceEl.style.display = 'none';
      } else {
        centerpieceEl.style.display = 'flex';
        centerpieceEl.innerHTML = `
          <div class="hero-mist-halo" aria-hidden="true"></div>
          ${PLF.getBottleSVG(spotFrag, 'extrait', 'pdp', true, true, { sizeLabel: sizeLbl })}
        `;
      }
    }

    if (featuredCardHost && PLF.FRAGRANCES.length > 0) {
      const codeStr = spotFrag.code ? `${PLF.escapeHtml(spotFrag.code)} ` : '';
      const priceLine = extUSD > 0
        ? `${PLF.fmtUSD(extUSD)} USD (${PLF.fmtVES(extUSD)})`
        : 'Consultar precio';

      featuredCardHost.innerHTML = `
        <article class="hero-featured-card" onclick="PLF.openDetailModal('${PLF.escapeHtml(spotFrag.id)}')">
          <div class="hfc-thumb">
            ${PLF.getBottleSVG(spotFrag, 'extrait', 'card', false, false, { sizeLabel: sizeLbl })}
          </div>
          <div class="hfc-info">
            <span class="hfc-kicker">${spotFrag.categoryName ? `Destacada · ${PLF.escapeHtml(spotFrag.categoryName)}` : 'Fragancia Destacada'}</span>
            <span class="hfc-title">${codeStr}${PLF.escapeHtml(spotFrag.name)}</span>
            <span class="hfc-price">${priceLine}</span>
            <div class="hfc-meta-row">
              <span class="hfc-star">★★★★★</span>
              <span>${PLF.escapeHtml(spotFrag.gender)} · ${PLF.escapeHtml(sizeLbl)}</span>
            </div>
          </div>
        </article>
      `;
    } else if (featuredCardHost) {
      featuredCardHost.innerHTML = '';
    }
  }

  function renderUniverses() {
    const grid = document.getElementById('homeUniversesGrid');
    if (!grid) return;

    const activeFams = PLF.FAMILIES.filter((f) => f.id !== 'all').slice(0, 4);
    const titleOverrides = {
      amaderado: 'Amaderados & Oud',
      dulce: 'Dulces & Gourmand',
      fresco: 'Frescos & Cítricos',
      floral: 'Florales & Rosas',
      citrico: 'Cítricos & Vibrantes',
    };

    grid.innerHTML = activeFams.map((u) => {
      const match = PLF.FRAGRANCES.find((f) => f.family === u.id || f.secondaryFamily === u.id)
        || { id: `uni-${u.id}`, name: u.singular.toUpperCase(), code: '', imageUrl: '' };
      const title = titleOverrides[u.id] || u.label;
      const visualHTML = u.imageUrl
        ? `<img src="${u.imageUrl}" alt="${PLF.escapeHtml(title)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" />`
        : `<div class="universe-tile-visual" aria-hidden="true">${PLF.getBottleSVG(match, 'extrait', 'hero')}</div>`;

      return `
        <a class="universe-tile" data-family="${PLF.escapeHtml(u.iconKey || u.id)}" href="tienda.html?familia=${PLF.escapeHtml(u.id)}">
          ${visualHTML}
          <div class="universe-tile-vignette" aria-hidden="true"></div>
          <div class="universe-tile-content">
            <h3 class="universe-tile-title">${PLF.escapeHtml(title)}</h3>
            <span class="universe-tile-btn">Explorar Colección →</span>
          </div>
        </a>
      `;
    }).join('');
  }

  function renderSplitPromoSection() {
    const pricesEl = document.getElementById('splitDuoPrices');
    const trayEl = document.getElementById('splitDuoTrayVisual');
    const quizPairEl = document.getElementById('splitQuizBottles');
    const preWaBtn = document.getElementById('prefooterWaBtn');

    const defSize = PLF.getDefaultSize();
    const sizeLbl = defSize ? defSize.label : '30 ml';
    const extP = PLF.getPresentationPriceUSD('extrait');
    const essP = PLF.getPresentationPriceUSD('essentiel');
    const refP = extP > 0 ? extP : essP;

    if (pricesEl) {
      if (refP > 0) {
        const duoTotal = Math.max(0, Number((refP * 2 - (PLF.state.duoDiscountUSD || 0)).toFixed(2)));
        const trioTotal = Math.max(0, Number((refP * 3 - (PLF.state.trioDiscountUSD || 0)).toFixed(2)));
        pricesEl.innerHTML = `
          <span>DÚO (2× ${PLF.escapeHtml(sizeLbl)}) <strong>${PLF.fmtActive(duoTotal)}</strong></span>
          <span>TRÍO (3× ${PLF.escapeHtml(sizeLbl)}) <strong>${PLF.fmtActive(trioTotal)}</strong></span>
        `;
      } else {
        pricesEl.innerHTML = `
          <span>DÚO (2× ${PLF.escapeHtml(sizeLbl)}) · <strong>Día &amp; Noche</strong></span>
          <span>TRÍO (3× ${PLF.escapeHtml(sizeLbl)}) · <strong>Colección Completa</strong></span>
        `;
      }
    }

    const f1 = PLF.FRAGRANCES[0] || { id: 'd1', name: 'EXTRAIT', code: '30ML', imageUrl: '' };
    const f2 = PLF.FRAGRANCES[1] || f1;
    const f3 = PLF.FRAGRANCES[2] || f2;

    if (trayEl) {
      trayEl.innerHTML = `
        <span class="duo-tray-seal">${PLF.escapeHtml(PLF.COMPANY.name)}</span>
        ${PLF.getBottleSVG(f1, 'essentiel', 'card', false, false, { sizeLabel: sizeLbl })}
        ${PLF.getBottleSVG(f2, 'extrait', 'card', false, true, { sizeLabel: sizeLbl })}
      `;
    }

    if (quizPairEl) {
      quizPairEl.innerHTML = `
        ${PLF.getBottleSVG(f2, 'extrait', 'card', true, false, { sizeLabel: sizeLbl })}
        ${PLF.getBottleSVG(f3, 'extrait', 'card', false, true, { sizeLabel: sizeLbl })}
      `;
    }

    if (preWaBtn) {
      const cleanPhone = (PLF.COMPANY.phoneWhatsapp || PLF.state.whatsappNumber || '').replace(/[^0-9]/g, '');
      const msg = encodeURIComponent(`Hola ${PLF.COMPANY.name}, quisiera una asesoría personalizada para elegir mi fragancia ideal.`);
      preWaBtn.href = cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
    }
  }

  PLF.setHomeCategory = function (catSlug) {
    activeCategory = catSlug;
    renderBestSellersFilters();
    renderBestSellersGrid();
  };

  PLF.setHomeGender = function (genderId) {
    activeGender = genderId;
    renderBestSellersFilters();
    renderBestSellersGrid();
  };

  function renderBestSellersFilters() {
    const catHost = document.getElementById('homeCategoryTabs');
    const genHost = document.getElementById('homeGenderTabs');

    if (catHost) {
      if (PLF.CATEGORIES.length > 0) {
        catHost.style.display = 'flex';
        const cats = [{ slug: 'all', name: 'Todas las líneas' }, ...PLF.CATEGORIES];
        catHost.innerHTML = cats.map((c) => `
          <button type="button" class="bs-cat-btn ${activeCategory === c.slug ? 'is-active' : ''}" onclick="PLF.setHomeCategory('${PLF.escapeHtml(c.slug)}')">
            ${PLF.escapeHtml(c.name)}
          </button>
        `).join('');
      } else {
        catHost.style.display = 'none';
      }
    }

    if (genHost) {
      genHost.innerHTML = PLF.GENDERS.map((g) => `
        <button type="button" class="bs-gender-btn ${activeGender === g.id ? 'is-active' : ''}" onclick="PLF.setHomeGender('${g.id}')">
          ${g.label}
        </button>
      `).join('');
    }
  }

  function renderBestSellersGrid() {
    const grid = document.getElementById('homeIconsGrid');
    const empty = document.getElementById('homeIconsEmpty');
    if (!grid || !empty) return;

    if (PLF.state.dbStatus === 'loading') {
      empty.style.display = 'none';
      grid.innerHTML = PLF.buildSkeletonCardsHTML(4);
      return;
    }

    if (PLF.state.dbStatus === 'error') {
      grid.innerHTML = '';
      empty.style.display = 'block';
      empty.innerHTML = `
        <h3 class="empty-title">No se pudo conectar con PocketBase</h3>
        <p class="empty-text">${PLF.escapeHtml(PLF.state.dbErrorMsg)}</p>
        <button type="button" class="btn-primary" onclick="PLF.loadFromPocketBase()">Reintentar conexión</button>
      `;
      return;
    }

    const list = PLF.FRAGRANCES.filter((f) => {
      if (activeCategory !== 'all' && f.categorySlug !== activeCategory) return false;
      if (activeGender !== 'all' && f.gender !== activeGender) return false;
      return true;
    }).sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || a.sortOrder - b.sortOrder);

    if (list.length === 0) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      empty.innerHTML = `
        <h3 class="empty-title">Sin fragancias en esta selección</h3>
        <p class="empty-text">Prueba quitando el filtro o agrega productos desde el panel administrativo.</p>
        <button type="button" class="btn-secondary" onclick="PLF.setHomeCategory('all'); PLF.setHomeGender('all')">Ver todos</button>
      `;
      return;
    }

    empty.style.display = 'none';
    grid.innerHTML = list.slice(0, 4).map((frag) => PLF.buildPerfumeCardHTML(frag)).join('');
  }

  PLF.renderPage = function () {
    renderBrandHero();
    renderUniverses();
    renderSplitPromoSection();
    renderBestSellersFilters();
    renderBestSellersGrid();
  };

  window.addEventListener('DOMContentLoaded', () => {
    PLF.mountShell('home');
    renderBestSellersFilters();
    renderUniverses();

    const params = new URLSearchParams(window.location.search);
    const shouldOpenTest = params.get('test') === '1';

    PLF.loadFromPocketBase(() => {
      if (shouldOpenTest && PLF.FRAGRANCES.length > 0 && !PLF.state.testOpen) {
        setTimeout(() => PLF.openTestModal(), 150);
      }
    });
  });
})(window.PLF);
