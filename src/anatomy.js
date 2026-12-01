(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.GymLevel = root.GymLevel || {};
  root.GymLevel.anatomy = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function bodyGuideSVG(zone, size = 56) {
    if (zone === 'scale') {
      return `<svg class="anatomy-svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Guía de peso corporal en báscula">
        <rect x="8" y="8" width="48" height="48" rx="12" fill="#0B0F19" stroke="#30363D" stroke-width="2"/>
        <rect x="18" y="15" width="28" height="11" rx="3" fill="#21262D" stroke="#38BDF8" stroke-width="1.6"/>
        <path d="M25 22l5-5 4 3 5-4" stroke="#22C55E" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M21 36v11M43 36v11" stroke="#6E7681" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="32" cy="42" r="2.2" fill="#38BDF8"/>
      </svg>`;
    }

    if (zone === 'height') {
      return `<svg class="anatomy-svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Guía de estatura o tamaño corporal">
        <rect x="1" y="1" width="62" height="62" rx="12" fill="#0B0F19" stroke="#30363D" stroke-width="1.5"/>
        <circle cx="25" cy="12" r="4.5" fill="#21262D" stroke="#6E7681" stroke-width="1.3"/>
        <path d="M21 18 L29 18 L35 23 L37 35 L34 36 L32 26 L30 39 L33 58 L27 58 L25 45 L23 58 L17 58 L20 39 L18 26 L16 36 L13 35 L15 23 Z"
              fill="#21262D" stroke="#6E7681" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M47 9 L47 58" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M43 13 L47 9 L51 13 M43 54 L47 58 L51 54" stroke="#22C55E" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M25 7.5 L47 7.5" stroke="#22C55E" stroke-width="1.5" stroke-dasharray="2.5 2"/>
      </svg>`;
    }

    let highlight = '';
    switch (zone) {
      case 'neck':
        highlight = `<ellipse cx="32" cy="17.5" rx="6" ry="2.2" fill="none" stroke="#22C55E" stroke-width="2.4"/>`;
        break;
      case 'shoulders':
        highlight = `
          <path d="M14 23 Q32 26.5 50 23" fill="none" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="14" cy="23" r="2.3" fill="#38BDF8"/>
          <circle cx="50" cy="23" r="2.3" fill="#38BDF8"/>`;
        break;
      case 'chest':
        highlight = `
          <path d="M20 28.5 Q32 31.5 44 28.5" fill="none" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="20" cy="28.5" r="1.6" fill="#38BDF8"/>
          <circle cx="44" cy="28.5" r="1.6" fill="#38BDF8"/>`;
        break;
      case 'armL':
        highlight = `
          <path d="M12.5 29 L19.5 29" stroke="#22C55E" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="16" cy="29" r="3.8" fill="none" stroke="#38BDF8" stroke-width="1.4"/>
          <rect x="4" y="4" width="12" height="12" rx="3" fill="#161B22" stroke="#38BDF8" stroke-width="1"/>
          <text x="10" y="13" text-anchor="middle" fill="#38BDF8" font-size="8.5" font-weight="700" font-family="system-ui, sans-serif">I</text>`;
        break;
      case 'armR':
        highlight = `
          <path d="M44.5 29 L51.5 29" stroke="#22C55E" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="48" cy="29" r="3.8" fill="none" stroke="#38BDF8" stroke-width="1.4"/>
          <rect x="48" y="4" width="12" height="12" rx="3" fill="#161B22" stroke="#38BDF8" stroke-width="1"/>
          <text x="54" y="13" text-anchor="middle" fill="#38BDF8" font-size="8.5" font-weight="700" font-family="system-ui, sans-serif">D</text>`;
        break;
      case 'waist':
        highlight = `<path d="M22.5 34.5 Q32 36.5 41.5 34.5" fill="none" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round"/>`;
        break;
      case 'abdomen':
        highlight = `
          <path d="M21.5 39 Q32 41 42.5 39" fill="none" stroke="#38BDF8" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="32" cy="39.5" r="2" fill="#22C55E"/>`;
        break;
      case 'hip':
        highlight = `<path d="M20 44 Q32 46.5 44 44" fill="none" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round"/>`;
        break;
      case 'thighL':
        highlight = `
          <path d="M21 50 L30 50" stroke="#22C55E" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="25.5" cy="50" r="3.6" fill="none" stroke="#38BDF8" stroke-width="1.2"/>
          <rect x="4" y="48" width="12" height="12" rx="3" fill="#161B22" stroke="#38BDF8" stroke-width="1"/>
          <text x="10" y="57" text-anchor="middle" fill="#38BDF8" font-size="8.5" font-weight="700" font-family="system-ui, sans-serif">I</text>`;
        break;
      case 'thighR':
        highlight = `
          <path d="M34 50 L43 50" stroke="#22C55E" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="38.5" cy="50" r="3.6" fill="none" stroke="#38BDF8" stroke-width="1.2"/>
          <rect x="48" y="48" width="12" height="12" rx="3" fill="#161B22" stroke="#38BDF8" stroke-width="1"/>
          <text x="54" y="57" text-anchor="middle" fill="#38BDF8" font-size="8.5" font-weight="700" font-family="system-ui, sans-serif">D</text>`;
        break;
      case 'calf':
        highlight = `
          <path d="M22.5 56.5 L29 56.5 M35 56.5 L41.5 56.5" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round"/>`;
        break;
      default:
        break;
    }

    return `<svg class="anatomy-svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Guía anatómica de medición">
      <rect x="1" y="1" width="62" height="62" rx="12" fill="#0B0F19" stroke="#30363D" stroke-width="1.5"/>
      <circle cx="32" cy="10" r="4.8" fill="#21262D" stroke="#6E7681" stroke-width="1.3"/>
      <path d="M27 16 L37 16 L47 21 L50 35 L46 36 L43 25 L41 39 L44 45 L41 60 L35 60 L32 46 L29 60 L23 60 L20 45 L23 39 L21 25 L18 36 L14 35 L17 21 Z"
            fill="#21262D" stroke="#6E7681" stroke-width="1.3" stroke-linejoin="round"/>
      ${highlight}
    </svg>`;
  }

  return {
    bodyGuideSVG
  };
});
