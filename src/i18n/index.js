/** UI texts of site and engine. Story texts live in each mission's text/ folder. */
import en from './en.json';
import de from './de.json';

import { LANGS, DEFAULT_LANG, localizedPath as routePath, routeOf } from './routes.js';
import { withBase } from './base.js';

export { LANGS, DEFAULT_LANG, routeOf, withBase };

/** Link to a page: its localized route under the base path. */
export const localizedPath = (lang, key) => withBase(routePath(lang, key));
const DICTS = { en, de };

/** Text for a key, with {placeholders} filled in. Missing keys fail loudly in development. */
export function t(lang, key, vars = {}) {
  const s = DICTS[lang]?.[key] ?? DICTS[DEFAULT_LANG][key];
  if (s === undefined) throw new Error(`Missing UI text: ${key}`);
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

/** A mission's localized field ({ en, de }) in a language. */
export const pick = (localized, lang) => localized[lang] ?? localized[DEFAULT_LANG];
