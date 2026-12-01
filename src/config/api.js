/** API / media origin. Empty in local Vite (uses proxy). Production defaults to API host. */
export const API_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN ||
  (import.meta.env.PROD ? 'https://api-civiclens.webstrail.com' : '')
).replace(/\/$/, '');

export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';
