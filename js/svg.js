// =============================================================================
// SVG.JS · Logotipo (claro/oscuro), íconos botánicos de línea fina,
// estrellas champagne y frascos de vidrio fotorrealistas con iluminación de estudio
// =============================================================================
window.PLF = window.PLF || {};

(function (PLF) {
  PLF.getBrandLogoSVG = function (width = 186, className = 'icon-svg', variant = 'dark') {
    const height = Math.round((width * 46) / 218);
    const isLight = variant === 'light';
    const textCol = isLight ? '#FFFFFF' : '#111418';
    const waveMain = isLight ? '#E6EBF0' : '#181C22';
    const waveSec = isLight ? '#8E99A8' : '#949EA9';

    return `
      <svg class="${className}" width="${width}" height="${height}" viewBox="0 0 218 46" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${PLF.escapeHtml(PLF.state.storeName)}">
        <path d="M18.5 11.5C18.5 11.5 6 24.8 6 32.8C6 39.5 11.4 44.5 18.2 44.5C25 44.5 30.2 39.4 30.2 32.8C30.2 26.2 22.8 18.2 18.5 11.5Z" fill="#00B4D8"/>
        <path d="M13.2 25.2C10.8 29.2 10.6 34.4 13.6 37.8" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-opacity="0.9"/>
        <path d="M25.6 44.2C32.4 38.8 33.4 29.8 27.6 21.8C22.4 14.6 20.6 8.8 24.4 2.4C18.2 8.2 18.4 16.2 23.8 23.6C28.8 30.4 29.6 38.4 25.6 44.2Z" fill="${waveMain}"/>
        <path d="M31.6 38.8C36.6 33.2 36.2 25.2 31.2 18.4C27.2 13 25.6 8.4 27.2 4.2C24.2 8.8 25.4 14.2 29.2 19.6C33.4 25.6 34.6 32.6 31.6 38.8Z" fill="${waveSec}"/>
        <text x="45" y="23.5" fill="${textCol}" font-family="Montserrat, sans-serif" font-weight="700" font-size="21.5" letter-spacing="0.6">PERFUMES</text>
        <line x1="45.5" y1="28.5" x2="212" y2="28.5" stroke="#00B4D8" stroke-width="1.4" stroke-linecap="round"/>
        <text x="45.5" y="42" fill="${textCol}" font-family="Montserrat, sans-serif" font-weight="300" font-size="11.2" letter-spacing="6.2">LA FÓRMULA</text>
      </svg>
    `;
  };


  PLF.getStackedLogoSVG = function (height = 42, className = 'brand-logo-stacked') {
    const width = Math.round((height * 176) / 48);
    return `
      <svg class="${className}" width="${width}" height="${height}" viewBox="0 0 176 48" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${PLF.escapeHtml(PLF.state.storeName)}">
        <g transform="translate(76, 1) scale(0.56)">
          <path d="M18.5 11.5C18.5 11.5 6 24.8 6 32.8C6 39.5 11.4 44.5 18.2 44.5C25 44.5 30.2 39.4 30.2 32.8C30.2 26.2 22.8 18.2 18.5 11.5Z" fill="#00B4D8"/>
          <path d="M13.2 25.2C10.8 29.2 10.6 34.4 13.6 37.8" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M25.6 44.2C32.4 38.8 33.4 29.8 27.6 21.8C22.4 14.6 20.6 8.8 24.4 2.4C18.2 8.2 18.4 16.2 23.8 23.6C28.8 30.4 29.6 38.4 25.6 44.2Z" fill="#00485C"/>
          <path d="M31.6 38.8C36.6 33.2 36.2 25.2 31.2 18.4C27.2 13 25.6 8.4 27.2 4.2C24.2 8.8 25.4 14.2 29.2 19.6C33.4 25.6 34.6 32.6 31.6 38.8Z" fill="#9CA8B8"/>
        </g>
        <text x="88" y="34.5" text-anchor="middle" fill="#5B6B7A" font-family="Montserrat, sans-serif" font-weight="600" font-size="7.2" letter-spacing="3.2">PERFUMES</text>
        <text x="88" y="45.5" text-anchor="middle" fill="#003847" font-family="Montserrat, sans-serif" font-weight="800" font-size="11.5" letter-spacing="2.2">LA FÓRMULA</text>
      </svg>
    `;
  };

  // Estrellas champagne sobrias (#B8934A en lugar de amarillo caricaturesco)
  PLF.getCardStarsSVG = function (score, size = 11) {
    const filled = Math.max(1, Math.min(5, Math.round(Number(score) || 5)));
    return Array.from({ length: 5 }, (_, idx) => {
      const fill = idx < filled ? '#B8934A' : '#DFE4EA';
      return `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" aria-hidden="true"><path d="M12 2.4l2.76 5.6 6.18.9-4.47 4.35 1.06 6.15L12 16.5l-5.53 2.9 1.06-6.15L3.06 8.9l6.18-.9L12 2.4z"/></svg>`;
    }).join('');
  };

  // Íconos botánicos y arquitectónicos monocromos en línea fina (sin clipart)
  PLF.getFamilyIconSVG = function (famId, size = 22) {
    switch (famId) {
      case 'all':
        return `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18"/><path d="M12 7l5 5-5 5-5-5 5-5z"/></svg>`;
      case 'dulce':
        return `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2C12 3.2 6.5 9.6 6.5 14a5.5 5.5 0 0 0 11 0c0-4.4-5.5-10.8-5.5-10.8z"/><path d="M9.6 14.2a2.5 2.5 0 0 0 2.4 2.4"/></svg>`;
      case 'citrico':
        return `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v16.4M3.8 12h16.4M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8"/></svg>`;
      case 'amaderado':
        return `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="8.5" ry="6.2"/><ellipse cx="12" cy="12" rx="5.2" ry="3.6"/><ellipse cx="12" cy="12" rx="2" ry="1.3"/></svg>`;
      case 'floral':
        return `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5c2 2.2 2 5.3 0 7.5-2-2.2-2-5.3 0-7.5z"/><path d="M19.5 12c-2.2 2-5.3 2-7.5 0 2.2-2 5.3-2 7.5 0z"/><path d="M12 19.5c-2-2.2-2-5.3 0-7.5 2 2.2 2 5.3 0 7.5z"/><path d="M4.5 12c2.2-2 5.3-2 7.5 0-2.2 2-5.3 2-7.5 0z"/><circle cx="12" cy="12" r="1.4"/></svg>`;
      case 'fresco':
        return `<svg class="icon-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9.5c2.2-1.8 4.4-1.8 6.6 0s4.4 1.8 6.6 0c1.4-1.1 2.7-1.5 3.8-1.2"/><path d="M3.5 14.5c2.2-1.8 4.4-1.8 6.6 0s4.4 1.8 6.6 0c1.4-1.1 2.7-1.5 3.8-1.2"/></svg>`;
      default:
        return '';
    }
  };

  function isValidHex(hex) {
    return typeof hex === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(hex.trim());
  }

  // Miniatura realista de frasco para el selector "Color del frasco"
  PLF.getBottleThumbHTML = function (bottle) {
    if (bottle && bottle.imageUrl) {
      return `<img src="${bottle.imageUrl}" alt="${PLF.escapeHtml(bottle.name)}" width="44" height="58" loading="lazy" style="width:44px;height:58px;object-fit:contain;display:block;" />`;
    }

    const capCol = isValidHex(bottle?.colorHex) ? bottle.colorHex.trim() : '#2B313A';
    const glassTint = isValidHex(bottle?.glassHex) ? bottle.glassHex.trim() : '#E9EDF2';
    const uid = String(bottle?.slug || bottle?.id || 'def').replace(/[^a-zA-Z0-9_-]/g, '');

    return `
      <svg class="icon-svg" width="42" height="56" viewBox="0 0 60 82" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="tc-sheen-${uid}" x1="22" y1="0" x2="38" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#000000" stop-opacity="0.28"/>
            <stop offset="28%" stop-color="#FFFFFF" stop-opacity="0.34"/>
            <stop offset="56%" stop-color="#000000" stop-opacity="0.02"/>
            <stop offset="82%" stop-color="#FFFFFF" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.35"/>
          </linearGradient>
          <linearGradient id="tg-body-${uid}" x1="15" y1="26" x2="45" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
            <stop offset="48%" stop-color="${glassTint}" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#CFD6DF" stop-opacity="0.88"/>
          </linearGradient>
          <radialGradient id="t-shadow-${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#111418" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#111418" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <ellipse cx="30" cy="76.5" rx="15" ry="2.6" fill="url(#t-shadow-${uid})"/>
        <!-- Tapa metálica con iluminación cilíndrica -->
        <rect x="22.5" y="7" width="15" height="17" rx="1.5" fill="${capCol}"/>
        <rect x="22.5" y="7" width="15" height="17" rx="1.5" fill="url(#tc-sheen-${uid})"/>
        <!-- Cuello metálico -->
        <rect x="24.5" y="24" width="11" height="3.5" fill="#B8C1CC"/>
        <rect x="24.5" y="24" width="11" height="3.5" fill="url(#tc-sheen-${uid})"/>
        <!-- Cuerpo de vidrio -->
        <rect x="15.5" y="27.5" width="29" height="47" rx="3.2" fill="url(#tg-body-${uid})" stroke="#C4CCD6" stroke-width="0.9"/>
        <!-- Base pesada de cristal -->
        <rect x="17" y="67.5" width="26" height="5.5" rx="1.5" fill="#DCE2EA" fill-opacity="0.82"/>
        <!-- Tubo atomizador -->
        <line x1="30" y1="28" x2="30" y2="67" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="0.9"/>
        <!-- Reflejos laterales de estudio -->
        <rect x="17.5" y="30" width="2.4" height="41" rx="1.2" fill="#FFFFFF" fill-opacity="0.82"/>
        <rect x="40.5" y="31" width="1.4" height="39" rx="0.7" fill="#FFFFFF" fill-opacity="0.5"/>
        <!-- Etiqueta minimalista -->
        <rect x="20.5" y="38" width="19" height="23" rx="0.8" fill="#FCFBF9" stroke="#DCE1E8" stroke-width="0.6"/>
        <line x1="24" y1="45" x2="36" y2="45" stroke="${capCol}" stroke-width="0.9"/>
        <line x1="23" y1="49" x2="37" y2="49" stroke="#181C22" stroke-width="1.2"/>
        <line x1="25.5" y1="53.5" x2="34.5" y2="53.5" stroke="#8C96A4" stroke-width="0.8"/>
      </svg>
    `;
  };

  // Frasco de vidrio fotorrealista con iluminación de estudio (softbox + refracción + etiqueta atelier)
  PLF.getBottleSVG = function (frag, presId = 'extrait', mode = 'card', fero = false, df = false, options = {}) {
    const safeFrag = frag || { id: 'la-formula', name: 'LA FÓRMULA', code: '', imageUrl: '' };
    const bottleObj = options && options.bottle ? options.bottle : null;
    const sizeText = String((options && options.sizeLabel) || '30 ML').trim().toUpperCase();
    const bottleName = String(safeFrag.name || '').trim();
    const nameFontSize = bottleName.length > 16 ? 4.4 : (bottleName.length > 12 ? 5.2 : (bottleName.length > 8 ? 6.0 : 6.9));
    const bottleFooter = safeFrag.code ? `${safeFrag.code} · ${sizeText}` : sizeText;
    const isExtrait = presId === 'extrait';
    const safeId = String(safeFrag.id || 'bottle').replace(/[^a-zA-Z0-9_-]/g, '');
    const bSlug = bottleObj ? String(bottleObj.slug || bottleObj.id).replace(/[^a-zA-Z0-9_-]/g, '') : 'std';
    const uid = `${safeId}-${presId}-${mode}-${bSlug}-${fero ? 1 : 0}-${df ? 1 : 0}`;
    const sizeMap = {
      card: { w: 94, h: 134 },
      hero: { w: 120, h: 170 },
      detail: { w: 130, h: 184 },
      pdp: { w: 192, h: 270 },
      related: { w: 78, h: 110 },
      quiz: { w: 96, h: 136 },
      runner: { w: 66, h: 94 },
    };
    const dims = sizeMap[mode] || sizeMap.card;

    // Si hay foto real cargada en PocketBase (frasco en PDP o perfume en general), se muestra con prioridad absoluta
    if (mode === 'pdp' && bottleObj && bottleObj.imageUrl) {
      return `<img src="${bottleObj.imageUrl}" alt="${PLF.escapeHtml(safeFrag.name)} · Frasco ${PLF.escapeHtml(bottleObj.name)}" width="${dims.w}" height="${dims.h}" loading="lazy" style="width:${dims.w}px;height:${dims.h}px;object-fit:contain;display:block;flex-shrink:0;filter:drop-shadow(0 14px 20px rgba(17,20,24,0.14));" />`;
    }

    if (safeFrag.imageUrl) {
      return `<img src="${safeFrag.imageUrl}" alt="${PLF.escapeHtml(safeFrag.name)}" width="${dims.w}" height="${dims.h}" loading="lazy" style="width:${dims.w}px;height:${dims.h}px;object-fit:contain;display:block;flex-shrink:0;filter:drop-shadow(0 12px 18px rgba(17,20,24,0.12));" />`;
    }

    // Tonos realistas de líquido de perfumería (champagne ámbar tenue para Extrait, cristal claro para Essentiel)
    let liqTop = isExtrait ? '#EFE3CD' : '#E7EFF4';
    let liqMid = isExtrait ? '#E3CFAF' : '#DCE7EE';
    let liqBot = isExtrait ? '#D2B488' : '#C8D8E3';
    if (df) {
      liqTop = isExtrait ? '#E7D3B1' : '#DCE9F0';
      liqMid = isExtrait ? '#D8BC8E' : '#CCDEE8';
      liqBot = isExtrait ? '#C19D67' : '#B6CDD9';
    }
    if (bottleObj && isValidHex(bottleObj.glassHex)) {
      liqTop = bottleObj.glassHex.trim();
      liqMid = bottleObj.glassHex.trim();
      liqBot = bottleObj.glassHex.trim();
    }

    // Color de tapa (negro cepillado/anodizado por defecto, o color personalizado del frasco)
    const customCap = bottleObj && isValidHex(bottleObj.colorHex) ? bottleObj.colorHex.trim() : '';
    const capBase = customCap || (isExtrait ? '#1C2026' : '#8A94A0');
    const accentRule = customCap || '#00B4D8';
    const presSubtitle = isExtrait ? 'EXTRAIT DE PARFUM' : 'ESSENTIEL';

    return `
      <svg class="icon-svg" width="${dims.w}" height="${dims.h}" viewBox="0 0 140 198" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <!-- Sombra suave de estudio sobre el suelo -->
          <radialGradient id="floor-${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#111418" stop-opacity="0.26"/>
            <stop offset="55%" stop-color="#111418" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#111418" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="contact-${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#111418" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#111418" stop-opacity="0"/>
          </radialGradient>

          <!-- Iluminación cilíndrica metálica para la tapa -->
          <linearGradient id="cap-light-${uid}" x1="48" y1="0" x2="92" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#000000" stop-opacity="0.36"/>
            <stop offset="22%" stop-color="#FFFFFF" stop-opacity="0.32"/>
            <stop offset="40%" stop-color="#FFFFFF" stop-opacity="0.06"/>
            <stop offset="68%" stop-color="#000000" stop-opacity="0.12"/>
            <stop offset="86%" stop-color="#FFFFFF" stop-opacity="0.2"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.42"/>
          </linearGradient>

          <!-- Cuello metálico cromado -->
          <linearGradient id="collar-${uid}" x1="56" y1="0" x2="84" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#858E9A"/>
            <stop offset="28%" stop-color="#ECEFF3"/>
            <stop offset="52%" stop-color="#B0B8C4"/>
            <stop offset="80%" stop-color="#E3E7EC"/>
            <stop offset="100%" stop-color="#767F8B"/>
          </linearGradient>

          <!-- Cuerpo de cristal exterior -->
          <linearGradient id="glass-wall-${uid}" x1="28" y1="54" x2="112" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.94"/>
            <stop offset="22%" stop-color="#F1F4F8" stop-opacity="0.58"/>
            <stop offset="78%" stop-color="#E5EAF0" stop-opacity="0.62"/>
            <stop offset="100%" stop-color="#CDD5DF" stop-opacity="0.88"/>
          </linearGradient>

          <!-- Líquido interno con profundidad vertical y lateral -->
          <linearGradient id="liq-v-${uid}" x1="70" y1="68" x2="70" y2="164" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${liqTop}" stop-opacity="0.88"/>
            <stop offset="52%" stop-color="${liqMid}" stop-opacity="0.94"/>
            <stop offset="100%" stop-color="${liqBot}" stop-opacity="0.98"/>
          </linearGradient>
          <linearGradient id="liq-side-${uid}" x1="35" y1="0" x2="105" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#000000" stop-opacity="0.12"/>
            <stop offset="16%" stop-color="#FFFFFF" stop-opacity="0.24"/>
            <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0"/>
            <stop offset="86%" stop-color="#FFFFFF" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.16"/>
          </linearGradient>

          <!-- Refracción de base gruesa de vidrio -->
          <linearGradient id="base-punt-${uid}" x1="32" y1="164" x2="108" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85"/>
            <stop offset="30%" stop-color="#D7DFE8" stop-opacity="0.72"/>
            <stop offset="68%" stop-color="#F7F9FB" stop-opacity="0.88"/>
            <stop offset="100%" stop-color="#C0C9D4" stop-opacity="0.85"/>
          </linearGradient>

          <!-- Papel mate de etiqueta -->
          <linearGradient id="paper-${uid}" x1="42" y1="78" x2="98" y2="152" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#F6F5F2"/>
          </linearGradient>
        </defs>

        <!-- Sombras de estudio realistas -->
        <ellipse cx="70" cy="187" rx="46" ry="6.5" fill="url(#floor-${uid})"/>
        <ellipse cx="70" cy="184.5" rx="34" ry="3.2" fill="url(#contact-${uid})"/>

        <!-- Tapa metálica anodizada -->
        <rect x="48" y="12" width="44" height="33" rx="2.2" fill="${capBase}"/>
        <rect x="48" y="12" width="44" height="33" rx="2.2" fill="url(#cap-light-${uid})"/>
        <!-- Borde biselado superior de la tapa -->
        <line x1="49.5" y1="13" x2="90.5" y2="13" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="0.8"/>
        <!-- Línea de unión tapa-cuello -->
        <rect x="48" y="43.5" width="44" height="1.5" fill="#000000" fill-opacity="0.22"/>

        <!-- Cuello atomizador cromado -->
        <rect x="57" y="45" width="26" height="8.5" rx="0.8" fill="url(#collar-${uid})"/>
        <line x1="57" y1="53.2" x2="83" y2="53.2" stroke="#6E7885" stroke-opacity="0.45" stroke-width="0.7"/>

        <!-- Cuerpo exterior de cristal tallado (bordes nítidos con hombro suave) -->
        <path d="M36 53.5H104C108.5 53.5 111.5 56.8 111.5 61.2V175.5C111.5 179.4 108.4 182.5 104.5 182.5H35.5C31.6 182.5 28.5 179.4 28.5 175.5V61.2C28.5 56.8 31.5 53.5 36 53.5Z" fill="url(#glass-wall-${uid})" stroke="#BCC5D0" stroke-width="1"/>

        <!-- Cavidad interior del vidrio + líquido -->
        <rect x="34.5" y="67" width="71" height="96.5" rx="2.5" fill="url(#liq-v-${uid})"/>
        <rect x="34.5" y="67" width="71" height="96.5" rx="2.5" fill="url(#liq-side-${uid})"/>

        <!-- Menisco superior del líquido -->
        <path d="M35.5 68.5C48 70.6 92 70.6 104.5 68.5" stroke="#FFFFFF" stroke-opacity="0.82" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="35" y="66.5" width="70" height="2" rx="1" fill="#FFFFFF" fill-opacity="0.45"/>

        <!-- Tubo atomizador sumergido con leve curvatura realista -->
        <path d="M70 53.5V110C70 132 71.8 150 74.5 163" stroke="#FFFFFF" stroke-opacity="0.62" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M70.6 53.5V110C70.6 132 72.4 150 75 163" stroke="#9AA5B2" stroke-opacity="0.28" stroke-width="0.6" stroke-linecap="round"/>

        <!-- Base pesada de cristal (punt / espesor inferior) -->
        <rect x="31.5" y="164" width="77" height="15.5" rx="2.2" fill="url(#base-punt-${uid})"/>
        <path d="M36 164.5H104" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="1.2"/>
        <path d="M38 176.5H102" stroke="#9EA8B5" stroke-opacity="0.4" stroke-width="0.8"/>

        <!-- Reflejos verticales de softbox izquierdo y derecho -->
        <rect x="31.2" y="57.5" width="3.8" height="120" rx="1.9" fill="#FFFFFF" fill-opacity="0.72"/>
        <rect x="36.8" y="61" width="1.2" height="114" rx="0.6" fill="#FFFFFF" fill-opacity="0.38"/>
        <rect x="105.4" y="58.5" width="2.4" height="118" rx="1.2" fill="#FFFFFF" fill-opacity="0.52"/>

        <!-- Sombra sutil detrás de la etiqueta -->
        <rect x="43" y="80" width="54" height="75" rx="1.2" fill="#111418" fill-opacity="0.06"/>

        <!-- Etiqueta minimalista de atelier (papel mate texturizado, sin píldoras caricaturescas) -->
        <rect x="42.5" y="79" width="55" height="75" rx="1" fill="url(#paper-${uid})" stroke="#DDDCE0" stroke-width="0.75"/>
        <!-- Marco interior ultrafino -->
        <rect x="45.2" y="81.7" width="49.6" height="69.6" rx="0.5" stroke="#E7E8EC" stroke-width="0.5"/>

        <!-- Micro-sello de gota minimalista -->
        <g transform="translate(65.4, 85.2) scale(0.24)">
          <path d="M18.5 11.5C18.5 11.5 6 24.8 6 32.8C6 39.5 11.4 44.5 18.2 44.5C25 44.5 30.2 39.4 30.2 32.8C30.2 26.2 22.8 18.2 18.5 11.5Z" fill="#00B4D8"/>
          <path d="M25.6 44.2C32.4 38.8 33.4 29.8 27.6 21.8C22.4 14.6 20.6 8.8 24.4 2.4C18.2 8.2 18.4 16.2 23.8 23.6C28.8 30.4 29.6 38.4 25.6 44.2Z" fill="#181C22"/>
        </g>

        <text x="70" y="102.5" text-anchor="middle" fill="#616B77" font-family="Montserrat, sans-serif" font-weight="500" font-size="3.6" letter-spacing="1.6">LA FÓRMULA</text>
        <line x1="53" y1="106.5" x2="87" y2="106.5" stroke="${accentRule}" stroke-width="0.65" stroke-opacity="0.85"/>

        <!-- Nombre principal de la fragancia -->
        <text x="70" y="119.5" text-anchor="middle" fill="#111418" font-family="Montserrat, sans-serif" font-weight="600" font-size="${nameFontSize}" letter-spacing="0.6">${PLF.escapeHtml(bottleName)}</text>

        <!-- Concentración tipográfica sobria (sin píldora azul chillona) -->
        <text x="70" y="129.5" text-anchor="middle" fill="#616B77" font-family="Montserrat, sans-serif" font-weight="500" font-size="3.2" letter-spacing="1.15">${presSubtitle}</text>

        ${(fero || df) ? `<text x="70" y="136.5" text-anchor="middle" fill="#008CA8" font-family="Montserrat, sans-serif" font-weight="600" font-size="2.8" letter-spacing="0.9">${fero && df ? 'EDICIÓN POTENCIADA' : (df ? 'DOBLE FIJACIÓN' : 'CON FEROMONAS')}</text>` : ''}

        <line x1="59" y1="141.5" x2="81" y2="141.5" stroke="#E2E5EA" stroke-width="0.5"/>
        <text x="70" y="147.8" text-anchor="middle" fill="#8A94A0" font-family="Montserrat, sans-serif" font-weight="500" font-size="3.3" letter-spacing="0.85">${PLF.escapeHtml(bottleFooter)}</text>
      </svg>
    `;
  };
})(window.PLF);
