/**
 * Root-absolute URLs of the site. It is served at "/" on an own domain and under "/<repo>/" on a GitHub project
 * page (BASE_PATH at build time, see astro.config.mjs).
 */
let root = '';
try { root = import.meta.env.BASE_URL.replace(/\/$/, ''); } catch { /* outside Vite */ }

export const withBase = (path) => root + path;
