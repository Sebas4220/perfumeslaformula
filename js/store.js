// =============================================================================
// STORE.JS · Vista de Tienda Estilo App Directa + Drawer "Filtrar y Ordenar"
// Visibles: Buscador, Familia, Género · En Drawer: Orden, Ocasión, Notas
// =============================================================================
window.PLF = window.PLF || {};

(function (PLF) {
  const OCCASIONS = [
    { id: 'all', label: 'Todas' },
    { id: 'diario', label: 'Día a Día' },
    { id: 'trabajo', label: 'Trabajo' },
    { id: 'noche', label: 'Citas y Noche' },
    { id: 'eventos', label: 'Eventos' },
  ];

  const SORT_OPTIONS = [
    { id: 'featured', label: 'Destacados' },
    { id: 'fix', label: 'Mayor fijación' },
    { id: 'name', label: 'Nombre (A–Z)' },
    { id: 'code', label: 'Código de fragancia' },
  ];

  function readStoreUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fam = (params.get('familia') || '').trim().toLowerCase();
      const gen = (params.get('genero') || '').trim();
      const occ = (params.get('ocasion') || '').trim().toLowerCase();
      const note = (params.get('nota') || '').trim();
      const q = (params.get('buscar') || '').trim();
      const openTest = params.get('test') === '1';

      if (fam && PLF.FAMILIES.some((f) => f.id === fam)) {
        PLF.state.familyFilter = fam;
      }
      if (gen && PLF.GENDERS.some((g) => g.id.toLowerCase() === gen.toLowerCase())) {
        const match = PLF.GENDERS.find((g) => g.id.toLowerCase() === gen.toLowerCase());
        PLF.state.genderFilter = match.id;
      }
      if (occ && OCCASIONS.some((o) => o.id === occ)) {
        PLF.state.occasionFilter = occ;
      }
      if (note) {
        PLF.state.noteFilter = note;
      }
      if (q) {
        PLF.state.searchQuery = q;
      }
      return { openTest };
    } catch (e) {
      return { openTest: false };
    }
  }

  function syncUrlState() {
    try {
      const url = new URL(window.location.href);
      const st = PLF.state;

      if (st.familyFilter !== 'all') url.searchParams.set('familia', st.familyFilter);
      else url.searchParams.delete('familia');

      if (st.genderFilter !== 'all') url.searchParams.set('genero', st.genderFilter);
      else url.searchParams.delete('genero');

      if (st.occasionFilter !== 'all') url.searchParams.set('ocasion', st.occasionFilter);
      else url.searchParams.delete('ocasion');

      if (st.noteFilter) url.searchParams.set('nota', st.noteFilter);
      else url.searchParams.delete('nota');

      if (st.searchQuery.trim()) url.searchParams.set('buscar', st.searchQuery.trim());
      else url.searchParams.delete('buscar');

      window.history.replaceState({}, '', url.toString());
    } catch (e) {}
  }

  function getFilteredFragrances() {
    const st = PLF.state;
    const q = st.searchQuery.trim().toLowerCase();
    const noteQ = st.noteFilter.trim().toLowerCase();

    const list = PLF.FRAGRANCES.filter((f) => {
      if (st.familyFilter !== 'all' && f.family !== st.familyFilter && f.secondaryFamily !== st.familyFilter) {
        return false;
      }
      if (st.genderFilter !== 'all' && f.gender !== st.genderFilter) {
        return false;
      }
      if (st.occasionFilter !== 'all') {
        const occs = Array.isArray(f.occasions) ? f.occasions : [];
        if (!occs.includes(st.occasionFilter)) return false;
      }
      if (noteQ) {
        const notesArr = Array.isArray(f.notes) ? f.notes : [];
        const hasNote = notesArr.some((n) => String(n).toLowerCase().includes(noteQ))
          || String(f.shortNotes || '').toLowerCase().includes(noteQ);
        if (!hasNote) return false;
      }
      if (q) {
        const famObj = PLF.FAMILIES.find((x) => x.id === f.family);
        const notesStr = Array.isArray(f.notes) ? f.notes.join(' ') : '';
        const hay = `${f.name} ${f.code} ${f.tendencia} ${f.gender} ${notesStr} ${f.shortNotes} ${f.salida} ${f.corazon} ${f.fondo} ${famObj ? famObj.label : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (st.sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    } else if (st.sortBy === 'fix') {
      list.sort((a, b) => b.fixBase - a.fixBase || a.name.localeCompare(b.name, 'es'));
    } else if (st.sortBy === 'code') {
      list.sort((a, b) => (a.code || 'ZZZ').localeCompare(b.code || 'ZZZ', 'es'));
    } else {
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
    }

    return list;
  }

  function getFamilyCount(famId) {
    if (famId === 'all') return PLF.FRAGRANCES.length;
    return PLF.FRAGRANCES.filter((f) => f.family === famId || f.secondaryFamily === famId).length;
  }

  function countDrawerFilters() {
    let n = 0;
    if (PLF.state.occasionFilter !== 'all') n += 1;
    if (PLF.state.noteFilter) n += 1;
    if (PLF.state.sortBy !== 'featured') n += 1;
    return n;
  }

  function syncFilterTriggerBadge() {
    const btn = document.getElementById('storeFilterTriggerBtn');
    const badge = document.getElementById('filterActiveCount');
    const count = countDrawerFilters();
    if (btn) btn.classList.toggle('has-active', count > 0);
    if (badge) {
      badge.textContent = String(count);
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
    }
  }

  function syncHelpStripWa() {
    const waBtn = document.getElementById('storeAskWaBtn');
    if (!waBtn) return;
    const cleanPhone = (PLF.state.whatsappNumber || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hola ${PLF.state.storeName}, estoy viendo el catálogo y quiero consultar por una fragancia.`);
    waBtn.href = cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
  }

  // ---------------------------------------------------------------------------
  // DRAWER DE FILTROS AVANZADOS (ORDEN · OCASIÓN · NOTAS)
  // ---------------------------------------------------------------------------
  PLF.openFilterDrawer = function () {
    PLF.closeDetailModal();
    PLF.closeBcvModal();
    PLF.closeCartDrawer();
    renderFilterDrawerContent();
    document.getElementById('storeFilterDrawer')?.classList.add('is-open');
  };

  PLF.closeFilterDrawer = function () {
    document.getElementById('storeFilterDrawer')?.classList.remove('is-open');
  };

  PLF.handleFilterBackdrop = function (event) {
    if (event.target.id === 'storeFilterDrawer') {
      PLF.closeFilterDrawer();
    }
  };

  PLF.clearDrawerFilters = function () {
    PLF.state.occasionFilter = 'all';
    PLF.state.noteFilter = '';
    PLF.state.sortBy = 'featured';
    syncUrlState();
    renderFilterDrawerContent();
    PLF.renderCatalog();
  };

  function renderFilterDrawerContent() {
    const sortHost = document.getElementById('drawerSortList');
    const occHost = document.getElementById('drawerOccasionRail');
    const notesSec = document.getElementById('drawerNotesSection');
    const notesHost = document.getElementById('drawerNotesRail');
    const applyBtn = document.getElementById('filterApplyBtn');
    const subEl = document.getElementById('filterDrawerSub');

    if (sortHost) {
      sortHost.innerHTML = SORT_OPTIONS.map((opt) => {
        const selected = PLF.state.sortBy === opt.id;
        return `
          <button type="button" class="fd-sort-opt ${selected ? 'is-selected' : ''}" role="radio" aria-checked="${selected ? 'true' : 'false'}" onclick="PLF.setSortBy('${opt.id}')">
            <span>${opt.label}</span>
            <span class="fd-radio"><span class="fd-radio-dot"></span></span>
          </button>
        `;
      }).join('');
    }

    if (occHost) {
      occHost.innerHTML = OCCASIONS.map((o) => `
        <button type="button" class="fd-chip ${PLF.state.occasionFilter === o.id ? 'is-active' : ''}" onclick="PLF.setOccasionFilter('${o.id}')">
          ${o.label}
        </button>
      `).join('');
    }

    if (notesSec && notesHost) {
      const freqMap = new Map();
      PLF.FRAGRANCES.forEach((f) => {
        const notes = Array.isArray(f.notes) ? f.notes : [];
        notes.forEach((raw) => {
          const clean = String(raw || '').trim();
          if (!clean || clean.length > 26) return;
          const key = clean.toLowerCase();
          if (!freqMap.has(key)) freqMap.set(key, { label: clean, count: 1 });
          else freqMap.get(key).count += 1;
        });
      });

      const topNotes = Array.from(freqMap.values())
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'))
        .slice(0, 14);

      if (topNotes.length === 0) {
        notesSec.style.display = 'none';
      } else {
        notesSec.style.display = 'flex';
        const activeLower = (PLF.state.noteFilter || '').toLowerCase();
        notesHost.innerHTML = topNotes.map((n) => {
          const isAct = activeLower === n.label.toLowerCase();
          return `
            <button type="button" class="fd-chip ${isAct ? 'is-active' : ''}" onclick="PLF.toggleNoteFilter('${PLF.escapeHtml(n.label).replace(/'/g, "\\'")}')">
              ${PLF.escapeHtml(n.label)}
            </button>
          `;
        }).join('');
      }
    }

    const totalMatches = PLF.state.dbStatus === 'ready' ? getFilteredFragrances().length : 0;
    if (applyBtn) {
      applyBtn.textContent = totalMatches === 1 ? 'Ver 1 perfume' : `Ver ${totalMatches} perfumes`;
    }
    if (subEl) {
      const activeCnt = countDrawerFilters();
      subEl.textContent = activeCnt > 0
        ? `${activeCnt} ${activeCnt === 1 ? 'filtro activo' : 'filtros activos'}`
        : 'Ocasión, notas olfativas y orden';
    }
  }

  // ---------------------------------------------------------------------------
  // CONTROLES VISIBLES (FAMILIA · GÉNERO · CHIPS ACTIVOS)
  // ---------------------------------------------------------------------------
  PLF.renderFamilyRail = function () {
    const rail = document.getElementById('familyRail');
    if (!rail) return;
    const ready = PLF.state.dbStatus === 'ready';

    rail.innerHTML = PLF.FAMILIES.map((f) => {
      const active = PLF.state.familyFilter === f.id;
      const count = ready ? getFamilyCount(f.id) : null;
      return `
        <button
          type="button"
          class="family-tab-btn ${active ? 'is-active' : ''}"
          role="tab"
          aria-selected="${active ? 'true' : 'false'}"
          onclick="PLF.setFamily('${f.id}')"
        >
          <span>${f.label}</span>
          ${count !== null ? `<span class="family-tab-count">${count}</span>` : ''}
        </button>
      `;
    }).join('');
  };

  PLF.renderGenderRail = function () {
    const rail = document.getElementById('genderRail');
    if (!rail) return;

    rail.innerHTML = PLF.GENDERS.map((g) => `
      <button
        type="button"
        class="gender-seg-btn ${PLF.state.genderFilter === g.id ? 'is-active' : ''}"
        onclick="PLF.setGenderFilter('${g.id}')"
      >${g.label}</button>
    `).join('');
  };

  function renderActiveFiltersBar() {
    const bar = document.getElementById('activeFiltersBar');
    if (!bar) return;

    const st = PLF.state;
    const tags = [];

    if (st.occasionFilter !== 'all') {
      const oObj = OCCASIONS.find((x) => x.id === st.occasionFilter);
      tags.push({ label: `Ocasión: ${oObj ? oObj.label : st.occasionFilter}`, action: "PLF.setOccasionFilter('all')" });
    }
    if (st.noteFilter) {
      tags.push({ label: `Nota: ${st.noteFilter}`, action: "PLF.toggleNoteFilter('')" });
    }
    if (st.sortBy !== 'featured') {
      const sObj = SORT_OPTIONS.find((x) => x.id === st.sortBy);
      tags.push({ label: `Orden: ${sObj ? sObj.label : st.sortBy}`, action: "PLF.setSortBy('featured')" });
    }
    if (st.searchQuery.trim()) {
      tags.push({ label: `"${st.searchQuery.trim()}"`, action: 'PLF.clearSearch()' });
    }

    if (tags.length === 0) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }

    bar.style.display = 'flex';
    bar.innerHTML = `
      ${tags.map((t) => `
        <button type="button" class="active-filter-tag" onclick="${t.action}">
          <span>${PLF.escapeHtml(t.label)}</span>
          <span class="active-filter-x" aria-hidden="true">×</span>
        </button>
      `).join('')}
      <button type="button" class="active-filter-clear" onclick="PLF.resetAllFilters()">Limpiar todo</button>
    `;
  }

  // ---------------------------------------------------------------------------
  // ACCIONES DE FILTRADO
  // ---------------------------------------------------------------------------
  PLF.setFamily = function (famId) {
    PLF.state.familyFilter = famId;
    PLF.renderFamilyRail();
    syncUrlState();
    PLF.renderCatalog();
  };

  PLF.setGenderFilter = function (genderId) {
    PLF.state.genderFilter = genderId;
    PLF.renderGenderRail();
    syncUrlState();
    PLF.renderCatalog();
  };

  PLF.setOccasionFilter = function (occId) {
    PLF.state.occasionFilter = occId;
    syncUrlState();
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) {
      renderFilterDrawerContent();
    }
  };

  PLF.toggleNoteFilter = function (noteLabel) {
    const clean = String(noteLabel || '').trim();
    if (!clean || PLF.state.noteFilter.toLowerCase() === clean.toLowerCase()) {
      PLF.state.noteFilter = '';
    } else {
      PLF.state.noteFilter = clean;
    }
    syncUrlState();
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) {
      renderFilterDrawerContent();
    }
  };

  PLF.setSortBy = function (val) {
    PLF.state.sortBy = val || 'featured';
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) {
      renderFilterDrawerContent();
    }
  };

  PLF.resetAllFilters = function () {
    PLF.state.familyFilter = 'all';
    PLF.state.genderFilter = 'all';
    PLF.state.occasionFilter = 'all';
    PLF.state.noteFilter = '';
    PLF.state.sortBy = 'featured';
    PLF.clearSearch();
    PLF.closeSearchBar();
    PLF.renderFamilyRail();
    PLF.renderGenderRail();
    syncUrlState();
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) {
      renderFilterDrawerContent();
    }
  };

  // ---------------------------------------------------------------------------
  // RENDER DE CUADRÍCULA DE PRODUCTOS
  // ---------------------------------------------------------------------------
  PLF.renderCatalog = function () {
    const st = PLF.state;
    const grid = document.getElementById('catalogGrid');
    const empty = document.getElementById('catalogEmpty');
    const heading = document.getElementById('catalogHeading');
    const subcount = document.getElementById('catalogSubcount');
    if (!grid || !empty || !heading) return;

    syncFilterTriggerBadge();
    renderActiveFiltersBar();

    if (st.dbStatus === 'loading') {
      heading.textContent = 'Tienda';
      if (subcount) subcount.textContent = 'Cargando catálogo...';
      empty.style.display = 'none';
      grid.innerHTML = PLF.buildSkeletonCardsHTML(8);
      return;
    }

    if (st.dbStatus === 'error') {
      heading.textContent = 'Tienda';
      if (subcount) subcount.textContent = 'Sin conexión';
      grid.innerHTML = '';
      empty.style.display = 'block';
      empty.innerHTML = `
        <div class="empty-icon">
          <svg class="icon-svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
        </div>
        <h3 class="empty-title">No se pudo conectar con PocketBase</h3>
        <p class="empty-text">${PLF.escapeHtml(st.dbErrorMsg)}</p>
        <button type="button" class="btn-primary" onclick="PLF.loadFromPocketBase()">Reintentar conexión</button>
      `;
      return;
    }

    if (PLF.FRAGRANCES.length === 0) {
      heading.textContent = 'Tienda';
      if (subcount) subcount.textContent = '0 fragancias';
      grid.innerHTML = '';
      empty.style.display = 'block';
      empty.innerHTML = `
        <div class="empty-icon">
          <svg class="icon-svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"></path></svg>
        </div>
        <h3 class="empty-title">Catálogo sin fragancias activas</h3>
        <p class="empty-text">Agrega registros en la colección <strong>fragrances</strong> con <strong>active</strong> encendido para mostrarlos aquí.</p>
        <button type="button" class="btn-primary" onclick="PLF.loadFromPocketBase()">Actualizar catálogo</button>
      `;
      return;
    }

    const list = getFilteredFragrances();
    const famObj = PLF.FAMILIES.find((x) => x.id === st.familyFilter) || PLF.FAMILIES[0];

    if (st.searchQuery.trim()) {
      heading.textContent = 'Resultados';
    } else if (st.familyFilter !== 'all') {
      heading.textContent = famObj.label;
    } else {
      heading.textContent = 'Tienda';
    }

    if (subcount) {
      subcount.textContent = list.length === PLF.FRAGRANCES.length
        ? `${list.length} ${list.length === 1 ? 'fragancia' : 'fragancias'}`
        : `${list.length} de ${PLF.FRAGRANCES.length} fragancias`;
    }

    if (list.length === 0) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      empty.innerHTML = `
        <div class="empty-icon">
          <svg class="icon-svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"></circle><path d="M20 20L16.5 16.5"></path></svg>
        </div>
        <h3 class="empty-title">Sin coincidencias</h3>
        <p class="empty-text">No encontramos fragancias con esa combinación de filtros.</p>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="btn-primary" onclick="PLF.resetAllFilters()">Ver todo el catálogo</button>
          <button type="button" class="btn-secondary" onclick="PLF.openTestModal()">Hacer Test</button>
        </div>
      `;
      return;
    }

    empty.style.display = 'none';
    grid.innerHTML = list.map((frag) => PLF.buildPerfumeCardHTML(frag)).join('');
  };

  PLF.renderPage = function () {
    syncHelpStripWa();
    PLF.renderFamilyRail();
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) {
      renderFilterDrawerContent();
    }
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') PLF.closeFilterDrawer();
  });

  window.addEventListener('DOMContentLoaded', () => {
    const { openTest } = readStoreUrlParams();
    PLF.mountShell('store');
    PLF.syncSearchInputs(PLF.state.searchQuery);
    PLF.renderFamilyRail();
    PLF.renderGenderRail();

    PLF.loadFromPocketBase(() => {
      if (openTest && PLF.FRAGRANCES.length > 0 && !PLF.state.testOpen) {
        setTimeout(() => PLF.openTestModal(), 150);
      }
    });
  });
})(window.PLF);
