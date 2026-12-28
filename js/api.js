// =============================================================================
// API.JS · Comunicación 100% con PocketBase
// Colecciones: store_config, fragrances, hero_slides, sizes, bottles, orders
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

  function selectBestConfigRecord(items) {
    if (!Array.isArray(items) || items.length === 0) return null;
    for (let i = items.length - 1; i >= 0; i--) {
      const rec = items[i];
      const ex = PLF.parseDbNumber(PLF.pickField(rec, ['extrait_price', 'extraitPrice', 'precio_extrait', 'extrait']));
      const es = PLF.parseDbNumber(PLF.pickField(rec, ['essentiel_price', 'essentielPrice', 'esencial_price', 'precio_essentiel', 'essentiel']));
      if (ex > 0 || es > 0) return rec;
    }
    return items[items.length - 1];
  }

  function applyStoreConfigRecord(cfg) {
    if (!cfg) return false;
    const st = PLF.state;

    const storeName = PLF.pickField(cfg, ['store_name', 'storeName', 'nombre_tienda']);
    if (storeName) st.storeName = String(storeName).trim();

    const tagline = PLF.pickField(cfg, ['tagline', 'subtitulo']);
    st.tagline = tagline ? String(tagline).trim() : '';

    const marquee = PLF.pickField(cfg, ['marquee_text', 'marqueeText', 'banner_text']);
    st.marqueeText = marquee ? String(marquee).trim() : '';

    const wa = PLF.pickField(cfg, ['whatsapp_number', 'whatsappNumber', 'whatsapp']);
    st.whatsappNumber = wa ? String(wa).trim() : '';

    const extraitVal = PLF.parseDbNumber(PLF.pickField(cfg, ['extrait_price', 'extraitPrice', 'precio_extrait', 'extrait']));
    const essentielVal = PLF.parseDbNumber(PLF.pickField(cfg, ['essentiel_price', 'essentielPrice', 'esencial_price', 'precio_essentiel', 'essentiel']));
    const feroVal = PLF.parseDbNumber(PLF.pickField(cfg, ['feromonas_price', 'feromonasPrice', 'precio_feromonas', 'feromonas']));
    const dfVal = PLF.parseDbNumber(PLF.pickField(cfg, ['doble_fijacion_price', 'dobleFijacionPrice', 'precio_doble_fijacion', 'doble_fijacion']));
    const comboVal = PLF.parseDbNumber(PLF.pickField(cfg, ['combo_price', 'comboPrice', 'precio_combo', 'combo']));

    PLF.PRESENTATIONS.extrait.priceUSD = extraitVal;
    PLF.PRESENTATIONS.essentiel.priceUSD = essentielVal;
    PLF.EXTRAS.feromonas.priceUSD = feroVal;
    PLF.EXTRAS.dobleFijacion.priceUSD = dfVal;
    PLF.EXTRAS.comboUSD = comboVal > 0 ? comboVal : Number((feroVal + dfVal).toFixed(2));
    PLF.EXTRAS.savingsUSD = Math.max(
      0,
      Number((PLF.EXTRAS.feromonas.priceUSD + PLF.EXTRAS.dobleFijacion.priceUSD - PLF.EXTRAS.comboUSD).toFixed(2))
    );

    const bcvVal = PLF.parseDbNumber(PLF.pickField(cfg, ['fallback_bcv', 'bcv_rate', 'tasa_bcv', 'dolar_bcv', 'bcv']));
    if (bcvVal > 0) {
      st.bcvRate = bcvVal;
      st.bcvSource = 'Tasa oficial BCV vigente';
    } else {
      st.bcvRate = 0;
      st.bcvSource = 'Tasa no definida en store_config';
    }

    st.bcvUpdatedAt = PLF.formatUpdatedDate(cfg.updated || cfg.created || '');
    st.configWarning = '';
    return true;
  }

  PLF.loadFromPocketBase = async function (onReadyCallback) {
    const st = PLF.state;
    st.dbStatus = 'loading';
    st.dbErrorMsg = '';
    st.configWarning = '';
    if (typeof PLF.refreshAll === 'function') PLF.refreshAll();

    const baseUrl = PLF.getPbBaseUrl();
    const [cfgRes, fragRes, slidesRes, sizesRes, bottlesRes] = await Promise.allSettled([
      PLF.pbGetRecords('store_config', '?perPage=50'),
      PLF.pbGetRecordsWithSortFallback('fragrances', '?perPage=100&sort=sortOrder,name', '?perPage=100'),
      PLF.pbGetRecordsWithSortFallback('hero_slides', '?perPage=20&sort=sortOrder', '?perPage=20'),
      PLF.pbGetRecordsWithSortFallback('sizes', '?perPage=50&sort=sortOrder,ml', '?perPage=50'),
      PLF.pbGetRecordsWithSortFallback('bottles', '?perPage=50&sort=sortOrder,name', '?perPage=50'),
    ]);

    if (cfgRes.status === 'rejected' && fragRes.status === 'rejected') {
      st.dbStatus = 'error';
      const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
      if (!baseUrl && !isLocal) {
        st.dbErrorMsg = 'Falta colocar la URL pública (HTTPS) de tu PocketBase en config.js (campo PB_URL) y volver a desplegar en Vercel.';
      } else {
        st.dbErrorMsg = `Error conectando a ${baseUrl || window.location.origin}. Verifica que tu servidor PocketBase esté activo (HTTPS) y las API rules de lectura estén abiertas.`;
      }
      st.bcvSource = 'Sin conexión con PocketBase';
      if (typeof PLF.refreshAll === 'function') PLF.refreshAll();
      return;
    }

    // 1. store_config
    if (cfgRes.status === 'fulfilled') {
      const cfg = selectBestConfigRecord(cfgRes.value.items);
      if (cfg) {
        applyStoreConfigRecord(cfg);
      } else {
        st.marqueeText = '';
        st.bcvRate = 0;
        st.bcvSource = 'Falta registro en store_config';
        st.configWarning = 'La tabla store_config está vacía. Crea un registro con tus precios y tasa BCV en PocketBase.';
      }
    } else {
      console.warn('Error leyendo store_config:', cfgRes.reason);
      st.marqueeText = '';
      st.bcvRate = 0;
      st.bcvSource = 'Sin acceso a store_config';
      st.configWarning = `No se pudo leer store_config (${cfgRes.reason?.message || 'error de red'}). Revisa en PocketBase que List/Search rule de store_config esté desbloqueado y vacío.`;
    }

    // 2. fragrances
    if (fragRes.status === 'fulfilled' && Array.isArray(fragRes.value.items)) {
      PLF.FRAGRANCES = fragRes.value.items.map((rec) => {
        const occasions = Array.isArray(rec.occasions)
          ? rec.occasions
          : (typeof rec.occasions === 'string' && rec.occasions ? [rec.occasions] : ['diario']);

        const imageUrl = rec.image
          ? `${baseUrl}/api/files/${rec.collectionId || 'fragrances'}/${rec.id}/${encodeURIComponent(rec.image)}?thumb=400x560`
          : '';

        const rawCode = PLF.pickField(rec, ['code', 'codigo', 'sku']);
        const rawTendencia = PLF.pickField(rec, ['tendencia', 'tendencia_olfativa', 'inspiracion', 'trend']);
        const rawNotesField = PLF.pickField(rec, ['notes', 'notas', 'olfactive_notes']);

        function splitNotesValue(val) {
          if (!val) return [];
          if (Array.isArray(val)) {
            return val.flatMap((item) => splitNotesValue(item));
          }
          if (typeof val === 'string') {
            const trimmed = val.trim();
            if (!trimmed) return [];
            if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
              try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) return splitNotesValue(parsed);
              } catch (e) {}
            }
            return trimmed
              .split(/[,;·|\n]+/)
              .map((s) => s.trim())
              .filter(Boolean);
          }
          return [];
        }

        let parsedNotes = splitNotesValue(rawNotesField);
        if (parsedNotes.length === 0) {
          parsedNotes = [
            ...splitNotesValue(rec.salida),
            ...splitNotesValue(rec.corazon),
            ...splitNotesValue(rec.fondo),
          ];
        }
        if (parsedNotes.length === 0) {
          parsedNotes = splitNotesValue(rec.shortNotes);
        }

        // Quitar duplicados respetando el orden y las mayúsculas originales
        const seenNotes = new Set();
        const notesList = parsedNotes.filter((n) => {
          const key = n.toLowerCase();
          if (seenNotes.has(key)) return false;
          seenNotes.add(key);
          return true;
        });

        return {
          pbId: rec.id,
          id: rec.slug || rec.id,
          code: rawCode ? String(rawCode).trim().toUpperCase() : '',
          tendencia: rawTendencia ? String(rawTendencia).trim() : '',
          name: String(rec.name || '').trim().toUpperCase(),
          gender: rec.gender || 'Unisex',
          family: rec.family || 'fresco',
          secondaryFamily: rec.secondaryFamily || '',
          occasions,
          intensity: rec.intensity || 'media',
          salida: rec.salida || '',
          corazon: rec.corazon || '',
          fondo: rec.fondo || '',
          notes: notesList,
          shortNotes: rec.shortNotes || notesList.slice(0, 4).join(' · '),
          reason: rec.reason || 'su perfil olfativo encaja con tus preferencias',
          fixBase: Number(rec.fixBase) || 4,
          estelaBase: Number(rec.estelaBase) || 4,
          sortOrder: Number(rec.sortOrder) || 999,
          imageUrl,
        };
      });
    } else {
      PLF.FRAGRANCES = [];
    }

    // 3. hero_slides (soporta imagen real de campaña en campo `image`)
    if (slidesRes.status === 'fulfilled' && Array.isArray(slidesRes.value.items)) {
      PLF.HERO_SLIDES = slidesRes.value.items.map((rec) => {
        const rawImg = PLF.pickField(rec, ['image', 'banner_image', 'photo', 'media']);
        const imgFile = Array.isArray(rawImg) ? rawImg[0] : rawImg;
        const imageUrl = imgFile
          ? `${baseUrl}/api/files/${rec.collectionId || 'hero_slides'}/${rec.id}/${encodeURIComponent(String(imgFile))}?thumb=1400x0`
          : '';
        return {
          id: rec.id,
          eyebrow: rec.eyebrow || '',
          title: rec.title || '',
          desc: rec.desc || '',
          cta: rec.cta || 'Armar mi Dúo ahora',
          bottleId: rec.bottle_slug || '',
          showBoost: Boolean(rec.show_boost),
          actionType: rec.action_type || 'combos',
          imageUrl,
        };
      });
    } else {
      PLF.HERO_SLIDES = [];
    }

    // 4. sizes (tamaños de envase: 15 ml, 30 ml, 50 ml, 100 ml, 120 ml)
    if (sizesRes.status === 'fulfilled' && Array.isArray(sizesRes.value.items)) {
      PLF.SIZES = sizesRes.value.items.map((rec) => {
        const mlVal = PLF.parseDbNumber(rec.ml);
        const label = String(rec.label || (mlVal > 0 ? `${mlVal} ml` : '')).trim();
        const slug = String(rec.slug || (mlVal > 0 ? `${mlVal}ml` : label.toLowerCase().replace(/\s+/g, ''))).trim();
        return {
          id: rec.id,
          slug,
          label: label || '30 ml',
          ml: mlVal,
          extraitPrice: PLF.parseDbNumber(PLF.pickField(rec, ['extrait_price', 'extraitPrice', 'precio_extrait'])),
          essentielPrice: PLF.parseDbNumber(PLF.pickField(rec, ['essentiel_price', 'essentielPrice', 'esencial_price', 'precio_essentiel'])),
          available: rec.available !== undefined ? Boolean(rec.available) : true,
          isDefault: Boolean(rec.is_default || rec.isDefault),
          sortOrder: Number(rec.sortOrder) || (mlVal || 999),
        };
      });
      PLF.SIZES.sort((a, b) => a.sortOrder - b.sortOrder || a.ml - b.ml);
    } else {
      PLF.SIZES = [];
    }

    // 5. bottles (colores / estilos de frasco)
    if (bottlesRes.status === 'fulfilled' && Array.isArray(bottlesRes.value.items)) {
      PLF.BOTTLES = bottlesRes.value.items.map((rec) => {
        const imageUrl = rec.image
          ? `${baseUrl}/api/files/${rec.collectionId || 'bottles'}/${rec.id}/${encodeURIComponent(rec.image)}?thumb=300x420`
          : '';
        return {
          id: rec.id,
          slug: String(rec.slug || rec.id).trim(),
          name: String(rec.name || '').trim(),
          colorHex: String(PLF.pickField(rec, ['color_hex', 'colorHex', 'color']) || '').trim(),
          glassHex: String(PLF.pickField(rec, ['glass_hex', 'glassHex']) || '').trim(),
          extraPrice: PLF.parseDbNumber(PLF.pickField(rec, ['extra_price', 'extraPrice', 'precio_extra'])),
          available: rec.available !== undefined ? Boolean(rec.available) : true,
          isDefault: Boolean(rec.is_default || rec.isDefault),
          sortOrder: Number(rec.sortOrder) || 999,
          imageUrl,
        };
      });
      PLF.BOTTLES.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
    } else {
      PLF.BOTTLES = [];
    }

    st.dbStatus = 'ready';
    if (typeof PLF.refreshAll === 'function') PLF.refreshAll();
    if (typeof onReadyCallback === 'function') onReadyCallback();
  };

  PLF.createOrderRecord = async function (payload) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${PLF.getPbBaseUrl()}/api/collections/orders/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        signal: controller.signal,
        body: JSON.stringify(payload),
      });
      clearTimeout(timeoutId);
      return res.ok;
    } catch (err) {
      console.warn('No se pudo registrar el pedido en PocketBase:', err);
      return false;
    }
  };
})(window.PLF);
