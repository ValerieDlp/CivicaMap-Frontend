// Configuración pública del cliente (variables VITE_* definidas en .env o en el hosting).
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || '';
export const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

// Datos de la portada/pie de página exigidos en la demostración.
export const TEAM_NAME = import.meta.env.VITE_TEAM_NAME || 'Equipo XX';
export const COURSE_NAME = import.meta.env.VITE_COURSE_NAME || '2026B-IH066_PSW';
export const TEAM_MEMBERS = (import.meta.env.VITE_TEAM_MEMBERS || 'De La Pena Zavala Valerie Nicole|Medeles Sanchez Ashley Geraldine')
  .split('|')
  .map((name) => name.trim())
  .filter(Boolean);

// URL de la aplicación principal de CivicaMap (mapa y reportes). En producción: VITE_MAIN_APP_URL
export const MAIN_APP_URL = import.meta.env.VITE_MAIN_APP_URL || 'http://localhost:5173/';
