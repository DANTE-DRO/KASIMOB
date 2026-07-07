// ==============================================
// KASIMOB - Frontend Configuration
// ==============================================
// IMPORTANT: After deploying backend to Render.com, replace API_BASE below
// with your Render URL, e.g. https://kasimob-backend.onrender.com

window.KASIMOB_CONFIG = {
  // Auto-detect: use same origin if the frontend is served from the backend,
  // otherwise fall back to localhost for local dev.
  API_BASE: (function () {
    // 👉 PASTE YOUR RENDER URL HERE after deploying (e.g. 'https://kasimob-backend.onrender.com'):
    const PROD_URL = '';

    if (PROD_URL) return PROD_URL;
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
      return `http://${location.hostname}:5055`;
    }
    return location.origin; // same-origin (works when backend serves frontend too)
  })(),
  CURRENCY: 'KSh',
  BRAND: 'KASIMOB',
  LOGO_URL: 'https://i.imgur.com/mt5Sppo.jpeg',
  SHIPPING_FEE: 300
};
