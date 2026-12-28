// =============================================================================
// API.JS · Comunicación 100% con PocketBase v6.0
// Colecciones públicas: company_info, store_settings, categories,
// olfactory_families, sizes, bottles, addons, fragrances, hero_slides
// Escritura pública: orders + order_items (normalizado para reportes)
// =============================================================================
window.PLF = window.PLF || {};

(function (PLF) {
  PLF.getPbBaseUrl = function () {
    const configured = (window.PLF_CONFIG && typeof window.PLF_CONFIG.PB_URL === 'string')
      ? window.PLF_CONFIG.PB_URL.trim().replace(/\/+$/, '')
      : '';
    if (configured) return configured;
    if (window.location.protocol === 'file:') return 'http://127.0.0.1:8090';
    const isLocalHost = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
    const isDevPort = ['5500', '5501', '5502', '3000', '5173', '8080'].includes(window.location.port);
    if (isLocalHost && isDevPort) return 'http://127.0.0.1:8090';
    return '';
  };

  PLF.pbFileUrl = function (collectionIdOrName, recordId, filename, thumb = '') {
    if (!filename || !recordId) return '';
    const cleanFile = Array.isArray(filename) ? filename[0] : filename;
    if (!cleanFile) return '';
    const base = PLF.getPbBaseUrl();
    const qs = thumb ? `?thumb=${encodeURIComponent(thumb)}` : '';
    return `${base}/api/files/${collectionIdOrName}/${recordId}/${encodeURIComponent(String(cleanFile))}${qs}`;
  };

  PLF.pbGetRecords = async function (collection, queryString = '') {
    const url = `${PLF.getPbBaseUrl()}/api/collections/${collection}/records${queryString}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status} en ${collection}`);
    return res.json();
  };

  PLF.pbGetRecordsWithSortFallback = async function (collection, sortedQuery, fallbackQuery) {
    try {
      return await PLF.pbGetRecords(collection, sortedQuery);
    } catch (err) {
      if (String(err.message || '').includes('HTTP 400')) {
        return PLF.pbGetRecords(collection, fallbackQuery);
      }
      throw err;
    }
  };

  function isValidHex(hex) {
    return typeof hex === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(hex.trim());
  }

  PLF.applyCompanyTheme = function () {
    const c = PLF.COMPANY;
    const root = document.documentElement;
    if (isValidHex(c.colorPrimary)) root.style.setProperty('--turquesa', c.colorPrimary);
    if (isValidHex(c.colorDeep)) root.style.setProperty('--brand-deep', c.colorDeep);
    if (isValidHex(c.colorAbyss)) root.style.setProperty('--brand-abyss', c.colorAbyss);
    if (isValidHex(c.colorTint)) root.style.setProperty('--brand-tint', c.colorTint);
    if (isValidHex(c.colorBg)) root.style.setProperty('--bg-base', c.colorBg);
    if (isValidHex(c.colorAccentWarm)) root.style.setProperty('--roble', c.colorAccentWarm);
    if (isValidHex(c.colorText)) root.style.setProperty('--grafito', c.colorText);

    if (c.faviconUrl) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = c.faviconUrl;
    }
  };

  function applyCompanyRecord(rec) {
    if (!rec) return;
    const c = PLF.COMPANY;
    const col = rec.collectionId || 'company_info';
    c.id = rec.id || '';
    if (rec.company_name) c.name = String(rec.company_name).trim();
    if (rec.slogan) c.slogan = String(rec.slogan).trim();
    if (rec.description) c.description = String(rec.description).trim();
    c.logoHorizontalUrl = PLF.pbFileUrl(col, rec.id, rec.logo_horizontal);
    c.logoStackedUrl = PLF.pbFileUrl(col, rec.id, rec.logo_stacked);
    c.logoLightUrl = PLF.pbFileUrl(col, rec.id, rec.logo_light);
    c.faviconUrl = PLF.pbFileUrl(col, rec.id, rec.favicon);

    if (isValidHex(rec.color_primary)) c.colorPrimary = rec.color_primary.trim();
    if (isValidHex(rec.color_deep)) c.colorDeep = rec.color_deep.trim();
    if (isValidHex(rec.color_abyss)) c.colorAbyss = rec.color_abyss.trim();
    if (isValidHex(rec.color_tint)) c.colorTint = rec.color_tint.trim();
    if (isValidHex(rec.color_bg)) c.colorBg = rec.color_bg.trim();
    if (isValidHex(rec.color_accent_warm)) c.colorAccentWarm = rec.color_accent_warm.trim();
    if (isValidHex(rec.color_text)) c.colorText = rec.color_text.trim();

    if (rec.phone_whatsapp) c.phoneWhatsapp = String(rec.phone_whatsapp).trim();
    if (rec.phone_display) c.phoneDisplay = String(rec.phone_display).trim();
    if (rec.email) c.email = String(rec.email).trim();
    if (rec.address_line) c.addressLine = String(rec.address_line).trim();
    if (rec.business_hours) c.businessHours = String(rec.business_hours).trim();
    if (rec.instagram_url) c.instagramUrl = String(rec.instagram_url).trim();
    if (rec.tiktok_url) c.tiktokUrl = String(rec.tiktok_url).trim();
    if (rec.facebook_url) c.facebookUrl = String(rec.facebook_url).trim();
    if (Array.isArray(rec.payment_methods) && rec.payment_methods.length > 0) {
      c.paymentMethods = rec.payment_methods;
    }
    if (rec.tax_id_or_rif) c.taxId = String(rec.tax_id_or_rif).trim();

    PLF.state.storeName = c.name;
    PLF.state.tagline = c.slogan;
    if (c.phoneWhatsapp) PLF.state.whatsappNumber = c.phoneWhatsapp;
    PLF.applyCompanyTheme();
  }

  function applySettingsRecord(rec) {
    if (!rec) return;
    const st = PLF.state;
    const bcvVal = PLF.parseDbNumber(PLF.pickField(rec, ['bcv_rate', 'fallback_bcv', 'tasa_bcv']));
    if (bcvVal > 0) {
      st.bcvRate = bcvVal;
      st.bcvSource = 'Tasa oficial BCV vigente';
    }
    const marq = PLF.pickField(rec, ['marquee_text', 'banner_text']);
    st.marqueeText = marq ? String(marq).trim() : '';

    const exDef = PLF.parseDbNumber(PLF.pickField(rec, ['extrait_price_default', 'extrait_price']));
    const esDef = PLF.parseDbNumber(PLF.pickField(rec, ['essentiel_price_default', 'essentiel_price']));
    if (exDef > 0) PLF.PRESENTATIONS.extrait.priceUSD = exDef;
    if (esDef > 0) PLF.PRESENTATIONS.essentiel.priceUSD = esDef;

    const comboVal = PLF.parseDbNumber(PLF.pickField(rec, ['combo_extras_price_usd', 'combo_price']));
    if (comboVal > 0) PLF.EXTRAS.comboUSD = comboVal;

    st.duoDiscountUSD = PLF.parseDbNumber(rec.duo_discount_usd);
    st.trioDiscountUSD = PLF.parseDbNumber(rec.trio_discount_usd);
    st.freeDeliveryMinUSD = PLF.parseDbNumber(rec.free_delivery_min_usd);
    st.storeOpen = rec.store_open !== undefined ? Boolean(rec.store_open) : true;
    st.bcvUpdatedAt = PLF.formatUpdatedDate(rec.updated || rec.created || '');
  }

  function splitNotesValue(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.flatMap((x) => splitNotesValue(x));
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return [];
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) return splitNotesValue(parsed);
        } catch (e) {}
      }
      return trimmed.split(/[,;·|\n]+/).map((s) => s.trim()).filter(Boolean);
    }
    return [];
  }

  PLF.loadFromPocketBase = async function (onReadyCallback) {
    const st = PLF.state;
    st.dbStatus = 'loading';
    st.dbErrorMsg = '';
    st.configWarning = '';
    if (typeof PLF.refreshAll === 'function') PLF.refreshAll();

    const baseUrl = PLF.getPbBaseUrl();
    const [
      compRes,
      settRes,
      catRes,
      famRes,
      sizesRes,
      bottlesRes,
      addonsRes,
      fragRes,
      slidesRes,
    ] = await Promise.allSettled([
      PLF.pbGetRecords('company_info', '?perPage=10'),
      PLF.pbGetRecords('store_settings', '?perPage=10'),
      PLF.pbGetRecordsWithSortFallback('categories', '?perPage=50&sort=sort_order,name', '?perPage=50'),
      PLF.pbGetRecordsWithSortFallback('olfactory_families', '?perPage=50&sort=sort_order,name', '?perPage=50'),
      PLF.pbGetRecordsWithSortFallback('sizes', '?perPage=50&sort=sort_order,ml', '?perPage=50'),
      PLF.pbGetRecordsWithSortFallback('bottles', '?perPage=50&sort=sort_order,name', '?perPage=50'),
      PLF.pbGetRecordsWithSortFallback('addons', '?perPage=50&sort=sort_order,name', '?perPage=50'),
      PLF.pbGetRecordsWithSortFallback(
        'fragrances',
        '?perPage=200&expand=category,primary_family,secondary_family&sort=sort_order,name',
        '?perPage=200&expand=category,primary_family,secondary_family'
      ),
      PLF.pbGetRecordsWithSortFallback(
        'hero_slides',
        '?perPage=20&expand=featured_fragrance&sort=sort_order',
        '?perPage=20&expand=featured_fragrance'
      ),
    ]);

    if (compRes.status === 'rejected' && settRes.status === 'rejected' && fragRes.status === 'rejected') {
      st.dbStatus = 'error';
      const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
      if (!baseUrl && !isLocal) {
        st.dbErrorMsg = 'Falta colocar la URL pública (HTTPS) de tu PocketBase en config.js (campo PB_URL).';
      } else {
        st.dbErrorMsg = `No se pudo conectar a ${baseUrl || window.location.origin}. Verifica que pocketbase.exe esté corriendo y hayas importado pocketbase_collections_la_formula_v6.json.`;
      }
      st.bcvSource = 'Sin conexión con PocketBase';
      if (typeof PLF.refreshAll === 'function') PLF.refreshAll();
      return;
    }

    // 1. company_info
    if (compRes.status === 'fulfilled' && Array.isArray(compRes.value.items) && compRes.value.items.length > 0) {
      const activeComp = compRes.value.items.find((r) => r.is_active) || compRes.value.items[0];
      applyCompanyRecord(activeComp);
    }

    // 2. store_settings
    if (settRes.status === 'fulfilled' && Array.isArray(settRes.value.items) && settRes.value.items.length > 0) {
      applySettingsRecord(settRes.value.items[settRes.value.items.length - 1]);
    } else {
      st.configWarning = 'Aún no hay datos base cargados. Abre admin.html e inicia sesión para cargar la configuración inicial con un clic.';
    }

    // 3. categories (Diseñador, Árabe, Nicho...)
    if (catRes.status === 'fulfilled' && Array.isArray(catRes.value.items)) {
      PLF.CATEGORIES = catRes.value.items
        .filter((r) => r.active !== false)
        .map((rec) => ({
          id: rec.id,
          slug: String(rec.slug || rec.id).trim().toLowerCase(),
          name: String(rec.name || '').trim(),
          description: String(rec.description || '').trim(),
          badgeHex: String(rec.badge_hex || '#00485C').trim(),
          imageUrl: PLF.pbFileUrl(rec.collectionId || 'categories', rec.id, rec.image, '600x600'),
          sortOrder: Number(rec.sort_order) || 99,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
    } else {
      PLF.CATEGORIES = [];
    }

    // 4. olfactory_families
    if (famRes.status === 'fulfilled' && Array.isArray(famRes.value.items) && famRes.value.items.length > 0) {
      const activeFams = famRes.value.items
        .filter((r) => r.active !== false)
        .map((rec) => ({
          id: String(rec.slug || rec.id).trim().toLowerCase(),
          pbId: rec.id,
          slug: String(rec.slug || rec.id).trim().toLowerCase(),
          label: String(rec.name || '').trim(),
          singular: String(rec.singular || rec.name || '').trim(),
          desc: String(rec.description || '').trim(),
          iconKey: String(rec.icon_key || rec.slug || 'fresco').trim().toLowerCase(),
          themeHex: String(rec.theme_hex || '#00485C').trim(),
          imageUrl: PLF.pbFileUrl(rec.collectionId || 'olfactory_families', rec.id, rec.image, '600x600'),
          sortOrder: Number(rec.sort_order) || 99,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, 'es'));

      PLF.FAMILIES = [PLF.DEFAULT_FAMILIES[0], ...activeFams];
    } else {
      PLF.FAMILIES = [...PLF.DEFAULT_FAMILIES];
    }

    // 5. sizes
    if (sizesRes.status === 'fulfilled' && Array.isArray(sizesRes.value.items)) {
      PLF.SIZES = sizesRes.value.items.map((rec) => {
        const mlVal = PLF.parseDbNumber(rec.ml);
        const label = String(rec.label || (mlVal > 0 ? `${mlVal} ml` : '30 ml')).trim();
        return {
          id: rec.id,
          slug: String(rec.slug || `${mlVal}ml`).trim(),
          label,
          ml: mlVal,
          extraitPrice: PLF.parseDbNumber(rec.extrait_price),
          essentielPrice: PLF.parseDbNumber(rec.essentiel_price),
          extraitOilMl: PLF.parseDbNumber(rec.extrait_oil_ml),
          essentielOilMl: PLF.parseDbNumber(rec.essentiel_oil_ml),
          available: rec.available !== undefined ? Boolean(rec.available) : true,
          isDefault: Boolean(rec.is_default),
          sortOrder: Number(rec.sort_order) || mlVal || 99,
        };
      }).sort((a, b) => a.sortOrder - b.sortOrder || a.ml - b.ml);
    } else {
      PLF.SIZES = [];
    }

    // 6. bottles
    if (bottlesRes.status === 'fulfilled' && Array.isArray(bottlesRes.value.items)) {
      PLF.BOTTLES = bottlesRes.value.items.map((rec) => ({
        id: rec.id,
        slug: String(rec.slug || rec.id).trim(),
        name: String(rec.name || '').trim(),
        colorHex: String(rec.color_hex || '').trim(),
        glassHex: String(rec.glass_hex || '').trim(),
        labelStyle: String(rec.label_style || '').trim(),
        extraPrice: PLF.parseDbNumber(rec.extra_price),
        stockUnits: PLF.parseDbNumber(rec.stock_units),
        available: rec.available !== undefined ? Boolean(rec.available) : true,
        isDefault: Boolean(rec.is_default),
        sortOrder: Number(rec.sort_order) || 99,
        imageUrl: PLF.pbFileUrl(rec.collectionId || 'bottles', rec.id, rec.image, '300x420'),
      })).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
    } else {
      PLF.BOTTLES = [];
    }

    // 7. addons (Feromonas & Doble Fijación)
    if (addonsRes.status === 'fulfilled' && Array.isArray(addonsRes.value.items)) {
      PLF.ADDONS = addonsRes.value.items
        .filter((r) => r.active !== false)
        .map((rec) => ({
          id: rec.id,
          slug: String(rec.slug || rec.id).trim().toLowerCase(),
          name: String(rec.name || '').trim(),
          desc: String(rec.description || '').trim(),
          priceUSD: PLF.parseDbNumber(rec.price_usd),
          sortOrder: Number(rec.sort_order) || 99,
        }));

      const fero = PLF.ADDONS.find((a) => a.slug.includes('fero'));
      const df = PLF.ADDONS.find((a) => a.slug.includes('doble') || a.slug.includes('fij'));
      if (fero) {
        PLF.EXTRAS.feromonas.id = fero.id;
        PLF.EXTRAS.feromonas.name = fero.name || PLF.EXTRAS.feromonas.name;
        PLF.EXTRAS.feromonas.desc = fero.desc || PLF.EXTRAS.feromonas.desc;
        PLF.EXTRAS.feromonas.priceUSD = fero.priceUSD;
      }
      if (df) {
        PLF.EXTRAS.dobleFijacion.id = df.id;
        PLF.EXTRAS.dobleFijacion.name = df.name || PLF.EXTRAS.dobleFijacion.name;
        PLF.EXTRAS.dobleFijacion.desc = df.desc || PLF.EXTRAS.dobleFijacion.desc;
        PLF.EXTRAS.dobleFijacion.priceUSD = df.priceUSD;
      }
      const sumExtras = Number((PLF.EXTRAS.feromonas.priceUSD + PLF.EXTRAS.dobleFijacion.priceUSD).toFixed(2));
      if (!PLF.EXTRAS.comboUSD || PLF.EXTRAS.comboUSD <= 0) {
        PLF.EXTRAS.comboUSD = sumExtras;
      }
      PLF.EXTRAS.savingsUSD = Math.max(0, Number((sumExtras - PLF.EXTRAS.comboUSD).toFixed(2)));
    }

    // 8. fragrances
    if (fragRes.status === 'fulfilled' && Array.isArray(fragRes.value.items)) {
      PLF.FRAGRANCES = fragRes.value.items
        .filter((rec) => rec.active !== false)
        .map((rec) => {
          const exp = rec.expand || {};
          const catRec = exp.category || PLF.CATEGORIES.find((c) => c.id === rec.category) || null;
          const fam1Rec = exp.primary_family || PLF.FAMILIES.find((f) => f.pbId === rec.primary_family) || null;
          const fam2Rec = exp.secondary_family || PLF.FAMILIES.find((f) => f.pbId === rec.secondary_family) || null;

          const occasions = Array.isArray(rec.occasions)
            ? rec.occasions
            : (typeof rec.occasions === 'string' && rec.occasions ? [rec.occasions] : ['diario']);

          let parsedNotes = splitNotesValue(rec.notes_list);
          if (parsedNotes.length === 0) {
            parsedNotes = [
              ...splitNotesValue(rec.notes_top),
              ...splitNotesValue(rec.notes_heart),
              ...splitNotesValue(rec.notes_base),
            ];
          }
          if (parsedNotes.length === 0) parsedNotes = splitNotesValue(rec.short_notes);

          const seen = new Set();
          const notesList = parsedNotes.filter((n) => {
            const k = n.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });

          const primarySlug = fam1Rec ? String(fam1Rec.slug || fam1Rec.id).toLowerCase() : 'fresco';
          const secondarySlug = fam2Rec ? String(fam2Rec.slug || fam2Rec.id).toLowerCase() : '';

          return {
            pbId: rec.id,
            id: rec.slug || rec.id,
            code: rec.code ? String(rec.code).trim().toUpperCase() : '',
            tendencia: rec.inspired_by ? String(rec.inspired_by).trim() : '',
            name: String(rec.name || '').trim().toUpperCase(),
            categoryId: rec.category || '',
            categorySlug: catRec ? String(catRec.slug || '').toLowerCase() : '',
            categoryName: catRec ? String(catRec.name || '').trim() : '',
            categoryBadgeHex: catRec ? String(catRec.badge_hex || catRec.badgeHex || '#00485C').trim() : '#00485C',
            gender: PLF.normalizeGender(rec.gender),
            familyId: rec.primary_family || '',
            family: primarySlug,
            familyLabel: fam1Rec ? String(fam1Rec.singular || fam1Rec.name || primarySlug) : primarySlug,
            secondaryFamily: secondarySlug,
            occasions,
            intensity: rec.intensity || 'media',
            salida: rec.notes_top || '',
            corazon: rec.notes_heart || '',
            fondo: rec.notes_base || '',
            notes: notesList,
            shortNotes: rec.short_notes || notesList.slice(0, 4).join(' · '),
            description: rec.description || '',
            reason: rec.quiz_reason || rec.description || 'su perfil olfativo encaja con tus preferencias',
            fixBase: Number(rec.fixation_score) || 4,
            estelaBase: Number(rec.sillage_score) || 4,
            oilStockMl: PLF.parseDbNumber(rec.oil_stock_ml),
            isFeatured: Boolean(rec.is_featured),
            isBestseller: Boolean(rec.is_bestseller),
            sortOrder: Number(rec.sort_order) || 999,
            imageUrl: PLF.pbFileUrl(rec.collectionId || 'fragrances', rec.id, rec.image, '400x560'),
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
    } else {
      PLF.FRAGRANCES = [];
    }

    // 9. hero_slides
    if (slidesRes.status === 'fulfilled' && Array.isArray(slidesRes.value.items)) {
      PLF.HERO_SLIDES = slidesRes.value.items
        .filter((rec) => rec.active !== false)
        .map((rec) => {
          const expFrag = rec.expand && rec.expand.featured_fragrance ? rec.expand.featured_fragrance : null;
          return {
            id: rec.id,
            eyebrow: rec.eyebrow || '',
            title: rec.title || '',
            desc: rec.desc || '',
            cta: rec.cta || 'Ver Catálogo',
            bottleId: expFrag ? (expFrag.slug || expFrag.id) : (rec.featured_fragrance || ''),
            showBoost: Boolean(rec.show_boost),
            actionType: rec.action_type || 'catalog',
            imageUrl: PLF.pbFileUrl(rec.collectionId || 'hero_slides', rec.id, rec.image, '1400x0'),
          };
        });
    } else {
      PLF.HERO_SLIDES = [];
    }

    st.dbStatus = 'ready';
    if (typeof PLF.refreshAll === 'function') PLF.refreshAll();
    if (typeof onReadyCallback === 'function') onReadyCallback();
  };

  // Crea pedido en `orders` + todas las líneas normalizadas en `order_items`
  PLF.createOrderWithItems = async function (orderPayload, itemsPayloads) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${PLF.getPbBaseUrl()}/api/collections/orders/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(orderPayload),
      });
      clearTimeout(timeoutId);
      if (!res.ok) return false;

      const createdOrder = await res.json();
      const orderId = createdOrder && createdOrder.id;
      if (orderId && Array.isArray(itemsPayloads) && itemsPayloads.length > 0) {
        await Promise.allSettled(
          itemsPayloads.map((item) =>
            fetch(`${PLF.getPbBaseUrl()}/api/collections/order_items/records`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...item, order: orderId }),
            })
          )
        );
      }
      return true;
    } catch (err) {
      console.warn('No se pudo registrar el pedido en PocketBase:', err);
      return false;
    }
  };
})(window.PLF);
