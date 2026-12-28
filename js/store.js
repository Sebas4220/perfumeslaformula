// =============================================================================
// STORE.JS · Vista de Tienda Directa v6.0
// Filtros visibles: Buscador, Categoría (Diseñador/Árabe), Género, Familias
// En Drawer "Filtrar": Orden, Ocasión y Notas olfativas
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
      const cat = (params.get('categoria') || '').trim().toLowerCase();
      const fam = (params.get('familia') || '').trim().toLowerCase();
      const gen = (params.get('genero') || '').trim();
      const occ = (params.get('ocasion') || '').trim().toLowerCase();
      const note = (params.get('nota') || '').trim();
      const q = (params.get('buscar') || '').trim();
      const openTest = params.get('test') === '1';

      if (cat) PLF.state.categoryFilter = cat;
      if (fam) PLF.state.familyFilter = fam;
      if (gen) PLF.state.genderFilter = PLF.normalizeGender(gen);
      if (occ && OCCASIONS.some((o) => o.id === occ)) PLF.state.occasionFilter = occ;
      if (note) PLF.state.noteFilter = note;
      if (q) PLF.state.searchQuery = q;
      return { openTest };
    } catch (e) {
      return { openTest: false };
    }
  }

  function syncUrlState() {
    try {
      const url = new URL(window.location.href);
      const st = PLF.state;

      if (st.categoryFilter !== 'all') url.searchParams.set('categoria', st.categoryFilter);
      else url.searchParams.delete('categoria');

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
      if (st.categoryFilter !== 'all' && f.categorySlug !== st.categoryFilter) return false;
      if (st.familyFilter !== 'all' && f.family !== st.familyFilter && f.secondaryFamily !== st.familyFilter) return false;
      if (st.genderFilter !== 'all' && f.gender !== st.genderFilter) return false;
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
        const notesStr = Array.isArray(f.notes) ? f.notes.join(' ') : '';
        const hay = `${f.name} ${f.code} ${f.tendencia} ${f.categoryName} ${f.gender} ${f.familyLabel} ${notesStr} ${f.shortNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (st.sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    else if (st.sortBy === 'fix') list.sort((a, b) => b.fixBase - a.fixBase || a.name.localeCompare(b.name, 'es'));
    else if (st.sortBy === 'code') list.sort((a, b) => (a.code || 'ZZZ').localeCompare(b.code || 'ZZZ', 'es'));
    else list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));

    return list;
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
    const cleanPhone = (PLF.COMPANY.phoneWhatsapp || PLF.state.whatsappNumber || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hola ${PLF.COMPANY.name}, estoy viendo el catálogo y quiero consultar por una fragancia.`);
    waBtn.href = cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
  }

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
    if (event.target.id === 'storeFilterDrawer') PLF.closeFilterDrawer();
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
        (Array.isArray(f.notes) ? f.notes : []).forEach((raw) => {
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
        notesHost.innerHTML = topNotes.map((n) => `
          <button type="button" class="fd-chip ${activeLower === n.label.toLowerCase() ? 'is-active' : ''}" onclick="PLF.toggleNoteFilter('${PLF.escapeHtml(n.label).replace(/'/g, "\\'")}')">
            ${PLF.escapeHtml(n.label)}
          </button>
        `).join('');
      }
    }

    const totalMatches = PLF.state.dbStatus === 'ready' ? getFilteredFragrances().length : 0;
    if (applyBtn) applyBtn.textContent = totalMatches === 1 ? 'Ver 1 perfume' : `Ver ${totalMatches} perfumes`;
    if (subEl) {
      const activeCnt = countDrawerFilters();
      subEl.textContent = activeCnt > 0 ? `${activeCnt} ${activeCnt === 1 ? 'filtro activo' : 'filtros activos'}` : 'Ocasión, notas olfativas y orden';
    }
  }

  PLF.renderCategoryRail = function () {
    const rail = document.getElementById('categoryRail');
    if (!rail) return;
    const ready = PLF.state.dbStatus === 'ready';
    const items = [{ slug: 'all', name: 'Todas las líneas' }, ...PLF.CATEGORIES];

    rail.innerHTML = items.map((c) => {
      const active = PLF.state.categoryFilter === c.slug;
      const cnt = ready
        ? (c.slug === 'all' ? PLF.FRAGRANCES.length : PLF.FRAGRANCES.filter((f) => f.categorySlug === c.slug).length)
        : null;
      return `
        <button type="button" class="family-tab-btn is-category ${active ? 'is-active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" onclick="PLF.setCategory('${PLF.escapeHtml(c.slug)}')">
          <span>${PLF.escapeHtml(c.name)}</span>
          ${cnt !== null ? `<span class="family-tab-count">${cnt}</span>` : ''}
        </button>
      `;
    }).join('');
  };

  PLF.renderFamilyRail = function () {
    const rail = document.getElementById('familyRail');
    if (!rail) return;
    const ready = PLF.state.dbStatus === 'ready';

    rail.innerHTML = PLF.FAMILIES.map((f) => {
      const active = PLF.state.familyFilter === f.id;
      const count = ready
        ? (f.id === 'all' ? PLF.FRAGRANCES.length : PLF.FRAGRANCES.filter((x) => x.family === f.id || x.secondaryFamily === f.id).length)
        : null;
      return `
        <button type="button" class="family-tab-btn ${active ? 'is-active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" onclick="PLF.setFamily('${PLF.escapeHtml(f.id)}')">
          <span>${PLF.escapeHtml(f.label)}</span>
          ${count !== null ? `<span class="family-tab-count">${count}</span>` : ''}
        </button>
      `;
    }).join('');
  };

  PLF.renderGenderRail = function () {
    const rail = document.getElementById('genderRail');
    if (!rail) return;
    rail.innerHTML = PLF.GENDERS.map((g) => `
      <button type="button" class="gender-seg-btn ${PLF.state.genderFilter === g.id ? 'is-active' : ''}" onclick="PLF.setGenderFilter('${g.id}')">
        ${g.label}
      </button>
    `).join('');
  };

  function renderActiveFiltersBar() {
    const bar = document.getElementById('activeFiltersBar');
    if (!bar) return;

    const st = PLF.state;
    const tags = [];
    if (st.categoryFilter !== 'all') {
      const cObj = PLF.CATEGORIES.find((x) => x.slug === st.categoryFilter);
      tags.push({ label: `Línea: ${cObj ? cObj.name : st.categoryFilter}`, action: "PLF.setCategory('all')" });
    }
    if (st.occasionFilter !== 'all') {
      const oObj = OCCASIONS.find((x) => x.id === st.occasionFilter);
      tags.push({ label: `Ocasión: ${oObj ? oObj.label : st.occasionFilter}`, action: "PLF.setOccasionFilter('all')" });
    }
    if (st.noteFilter) tags.push({ label: `Nota: ${st.noteFilter}`, action: "PLF.toggleNoteFilter('')" });
    if (st.sortBy !== 'featured') {
      const sObj = SORT_OPTIONS.find((x) => x.id === st.sortBy);
      tags.push({ label: `Orden: ${sObj ? sObj.label : st.sortBy}`, action: "PLF.setSortBy('featured')" });
    }
    if (st.searchQuery.trim()) tags.push({ label: `"${st.searchQuery.trim()}"`, action: 'PLF.clearSearch()' });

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

  PLF.setCategory = function (catSlug) {
    PLF.state.categoryFilter = catSlug;
    PLF.renderCategoryRail();
    syncUrlState();
    PLF.renderCatalog();
  };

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
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) renderFilterDrawerContent();
  };

  PLF.toggleNoteFilter = function (noteLabel) {
    const clean = String(noteLabel || '').trim();
    PLF.state.noteFilter = (!clean || PLF.state.noteFilter.toLowerCase() === clean.toLowerCase()) ? '' : clean;
    syncUrlState();
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) renderFilterDrawerContent();
  };

  PLF.setSortBy = function (val) {
    PLF.state.sortBy = val || 'featured';
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) renderFilterDrawerContent();
  };

  PLF.resetAllFilters = function () {
    PLF.state.categoryFilter = 'all';
    PLF.state.familyFilter = 'all';
    PLF.state.genderFilter = 'all';
    PLF.state.occasionFilter = 'all';
    PLF.state.noteFilter = '';
    PLF.state.sortBy = 'featured';
    PLF.clearSearch();
    PLF.closeSearchBar();
    PLF.renderCategoryRail();
    PLF.renderFamilyRail();
    PLF.renderGenderRail();
    syncUrlState();
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) renderFilterDrawerContent();
  };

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
        <h3 class="empty-title">No se pudo conectar con PocketBase</h3>
        <p class="empty-text">${PLF.escapeHtml(st.dbErrorMsg)}</p>
        <button type="button" class="btn-primary" onclick="PLF.loadFromPocketBase()">Reintentar conexión</button>
      `;
      return;
    }

    const list = getFilteredFragrances();
    const catObj = PLF.CATEGORIES.find((x) => x.slug === st.categoryFilter);
    const famObj = PLF.FAMILIES.find((x) => x.id === st.familyFilter);

    if (st.searchQuery.trim()) heading.textContent = 'Resultados';
    else if (catObj) heading.textContent = `Línea ${catObj.name}`;
    else if (famObj && famObj.id !== 'all') heading.textContent = famObj.label;
    else heading.textContent = 'Tienda';

    if (subcount) {
      subcount.textContent = list.length === PLF.FRAGRANCES.length
        ? `${list.length} ${list.length === 1 ? 'fragancia' : 'fragancias'}`
        : `${list.length} de ${PLF.FRAGRANCES.length} fragancias`;
    }

    if (list.length === 0) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      empty.innerHTML = `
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
    PLF.renderCategoryRail();
    PLF.renderFamilyRail();
    PLF.renderCatalog();
    if (document.getElementById('storeFilterDrawer')?.classList.contains('is-open')) renderFilterDrawerContent();
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') PLF.closeFilterDrawer();
  });

  window.addEventListener('DOMContentLoaded', () => {
    const { openTest } = readStoreUrlParams();
    PLF.mountShell('store');
    PLF.syncSearchInputs(PLF.state.searchQuery);
    PLF.renderCategoryRail();
    PLF.renderFamilyRail();
    PLF.renderGenderRail();

    PLF.loadFromPocketBase(() => {
      if (openTest && PLF.FRAGRANCES.length > 0 && !PLF.state.testOpen) {
        setTimeout(() => PLF.openTestModal(), 150);
      }
    });
  });
})(window.PLF);
