import { containsText } from './containsText.js';
import { labels } from './labels.js';

// Narrows the implemented script to matching passages. The page loads this before editReader.js, so
// the search there steps through the passages which are still visible.
const language = document.documentElement.lang;
const ui = labels[language];
const storageKey = 'glimmer:script-reader:filter';
const returnKey = 'glimmer:script-reader:return';
const names = ['speaker', 'room', 'section'];
const search = document.querySelector('form[role="search"]');
const query = search.querySelector('input');
const form = document.getElementById('script-filters');
const summary = document.getElementById('filter-result');
const count = summary.querySelector('output');
const contextBar = document.getElementById('context-bar');
const empty = document.getElementById('no-matches');
const articles = [...document.querySelectorAll('.line')];
const blocks = [...document.querySelectorAll('main > section:not(#no-matches)')];
const contents = [...document.querySelectorAll('.contents a')];
// The passage opened in context while the filters are suspended, and where the match list was.
let context = null;
let position = 0;

const values = () => ({
  text: query.value.trim(), ...Object.fromEntries(names.map(name => [name, form.elements[name].value])),
});
const isActive = filters => Object.values(filters).some(Boolean);

function matches(article, { text, speaker, room, section }) {
  const { dataset } = article;
  const inRun = dataset.section !== 'other-dialogue';
  const rooms = dataset.rooms.split(' ').filter(Boolean);
  return (!speaker || dataset.speaker === speaker)
    && (!room || (room === 'none' ? !rooms.length : rooms.includes(room)))
    && (!section || dataset.section === section || (section === 'run' && inRun))
    && (!text || containsText(article, text.toLocaleLowerCase(language)));
}

function remember() {
  const filters = values();
  try {
    if (isActive(filters)) sessionStorage.setItem(storageKey, JSON.stringify({ filters, context, position }));
    else sessionStorage.removeItem(storageKey);
  } catch { /* Filters then last until the page is left. */ }
}

/** Show the matches under their scene headings, or the whole script while a passage is read in context. */
function apply() {
  const filters = values();
  const active = isActive(filters);
  if (!active) context = null;
  const narrowed = active && !context;
  const found = new Set(active ? articles.filter(article => matches(article, filters)) : articles);
  let previous;
  for (const article of articles) {
    article.hidden = narrowed && !found.has(article);
    article.querySelector('.in-context').hidden = !narrowed;
    article.classList.toggle('context', article.id === context);
    const triggers = article.querySelector(':scope > .triggers');
    if (triggers && !article.hidden) {
      // Neighbours share one description of their trigger. Its first visible passage carries it.
      triggers.classList.toggle('shared', previous === triggers.textContent);
      previous = triggers.textContent;
    }
  }

  // The actions of a visit belong to the room or section, but say nothing about a speaker or a text.
  const withCues = !narrowed || (!filters.speaker && !filters.text);
  const scenes = new Set([...found].map(article => article.dataset.section));
  let scene;
  for (const element of document.getElementById('run').children) {
    if (element.matches('.room')) scene = element.id;
    if (element.matches('.room, .cue, .choice')) {
      element.hidden = narrowed && (!scenes.has(scene) || (!element.matches('.room') && !withCues));
    }
  }
  for (const block of blocks) block.hidden = narrowed && !block.querySelector('.line:not([hidden])');
  for (const link of contents) link.hidden = Boolean(document.querySelector(link.hash).closest('[hidden]'));

  empty.hidden = !narrowed || found.size > 0;
  summary.hidden = !active;
  count.textContent = active ? ui.matches(found.size, [...found].filter(article => article.dataset.section !== 'other-dialogue').length) : '';
  contextBar.hidden = !context;
  // The script navigation marks the current scene on scroll. A new selection moves the scenes as well.
  window.dispatchEvent(new Event('scroll'));
}

/** An old link target must not reopen its passage when the page loads again. */
function forgetHash() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

function change() {
  const top = document.querySelector('.masthead').getBoundingClientRect().bottom;
  const reading = window.scrollY && articles.find(article => article.getBoundingClientRect().bottom > top);
  context = null;
  forgetHash();
  apply();
  remember();
  // A new selection starts at its first match. Without filters the script stays where the writer was reading.
  if (reading && !isActive(values())) reading.scrollIntoView();
  else window.scrollTo({ top: 0 });
}

function openContext(article) {
  position = window.scrollY;
  context = article.id;
  apply();
  remember();
  article.scrollIntoView({ block: 'center' });
  article.querySelector('summary').focus({ preventScroll: true });
}

function showMatches() {
  const article = document.getElementById(context);
  context = null;
  forgetHash();
  apply();
  remember();
  window.scrollTo({ top: position });
  article.querySelector('.in-context').focus({ preventScroll: true });
}

/** A link can point to a passage which the filters hide, for example from the other language. */
function followHash() {
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (!target || !target.closest('[hidden]')) return;
  if (target.matches('.line')) openContext(target);
}

for (const article of articles) {
  article.querySelector('.in-context').addEventListener('click', () => openContext(article));
}
// Leaving for the game keeps the place on screen. Its link back names the passage.
for (const article of articles) {
  article.querySelector('a.play')?.addEventListener('click', () => {
    try { sessionStorage.setItem(returnKey, JSON.stringify({ id: article.id, top: article.getBoundingClientRect().top })); }
    catch { /* The link back then shows the passage at the top. */ }
  });
}
window.addEventListener('load', async () => {
  let place;
  try {
    place = JSON.parse(sessionStorage.getItem(returnKey));
    sessionStorage.removeItem(returnKey);
  } catch { return; }
  if (!place || location.hash !== `#${place.id}`) return;
  await document.fonts.ready;
  const article = document.getElementById(place.id);
  window.scrollBy({ top: article.getBoundingClientRect().top - place.top });
  article.querySelector('a.play').focus({ preventScroll: true });
});
query.addEventListener('input', change);
form.addEventListener('change', change);
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', () => {
  query.value = '';
  // The controls are cleared after this event.
  setTimeout(() => query.dispatchEvent(new Event('input')));
});
contextBar.querySelector('button').addEventListener('click', showMatches);
window.addEventListener('hashchange', followHash);
// The editor fills in saved drafts after this script. The text filter reads what is on the page.
document.addEventListener('drafts-restored', apply);

try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  query.value = saved?.filters?.text ?? '';
  for (const name of names) {
    const select = form.elements[name];
    const value = saved?.filters?.[name];
    select.value = [...select.options].some(option => option.value === value) ? value : '';
  }
  if (articles.some(article => article.id === saved?.context)) context = saved.context;
  if (Number.isFinite(saved?.position)) position = saved.position;
} catch { /* An unreadable entry leaves the script unfiltered. */ }
form.hidden = false;
apply();
followHash();
