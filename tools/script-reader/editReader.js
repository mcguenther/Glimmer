import { resolveDialogue } from '../../src/engine/dialogue.js';
import { labels } from './labels.js';

const language = document.documentElement.lang;
const otherLanguage = language === 'de' ? 'en' : 'de';
const ui = labels[language];
const revision = document.querySelector('[data-revision]').dataset.revision;
const storageKey = 'glimmer:script-reader:draft';
const placeholder = /\{([A-Za-z0-9_]+)\}/g;
const invalidCharacters = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uD800-\uDFFF]/u;
const select = id => document.getElementById(id);
const mode = select('edit-mode');
const tools = select('edit-tools');
const count = select('draft-count');
const json = select('draft-json');
const download = select('download-draft');
const copy = select('copy-draft');
const status = select('edit-status');
const save = select('save-draft');
const saveDetail = select('save-detail');
const staleDrafts = select('stale-drafts');
const staleJson = select('stale-json');
const discardStale = select('discard-stale');
const lines = new Map();
const changes = new Map();
let older = [];
let editing = false;
let saving = false;
let needsReload = false;
let notice = '';
let detail = '';

const changeKey = (id, lang) => `${id}:${lang}`;
const placeholders = text => [...new Set([...text.matchAll(placeholder)].map(match => match[1]))].sort().join(',');

function errorFor({ revised, original }) {
  if (!revised.trim()) return ui.missingText;
  if (invalidCharacters.test(revised)) return ui.invalidText;
  if (placeholders(revised) !== placeholders(original) || /[{}]/.test(revised.replace(placeholder, ''))) {
    return ui.invalidPlaceholders;
  }
  return '';
}

function renderLine(id, line) {
  const draft = changes.get(changeKey(id, language));
  const alternate = changes.get(changeKey(id, otherLanguage));
  const original = line.templates[language];
  const revised = draft?.revised ?? original;
  const error = draft ? errorFor(draft) : '';
  const label = draft ? language : otherLanguage;
  const review = draft && !alternate ? ui.draftReview(otherLanguage.toUpperCase()) : '';

  for (const occurrence of line.occurrences) {
    const { editor, words, parameters, initial, input, discard, warning, draftLabel, reviewLabel, recording } = occurrence;
    editor.hidden = !editing;
    const resolved = draft && resolveDialogue({ [id]: { text: { [language]: revised }, voice: [] } }, id, language, parameters);
    words.textContent = resolved ? resolved.text : initial;
    if (input.value !== revised) input.value = revised;
    input.disabled = discard.disabled = saving || needsReload;
    input.setAttribute('aria-invalid', String(Boolean(error)));
    warning.hidden = !error;
    warning.textContent = error;
    draftLabel.hidden = !draft && !alternate;
    draftLabel.textContent = `${ui.draft} · ${label.toUpperCase()}`;
    const reviewText = [review, draft && recording === 'current' ? ui.draftRecording : ''].filter(Boolean).join(' ');
    reviewLabel.hidden = !reviewText;
    reviewLabel.textContent = reviewText;
    discard.hidden = !draft;
  }
}

function renderExport() {
  const edits = [...changes.values()].sort((first, second) =>
    changeKey(first.id, first.language).localeCompare(changeKey(second.id, second.language)));
  const invalid = edits.some(errorFor);
  download.disabled = copy.disabled = !edits.length || invalid;
  if (save) save.disabled = download.disabled || saving || needsReload;
  count.textContent = `(${edits.length})`;
  json.value = download.disabled ? '' : JSON.stringify({ version: 1, revision, changes: edits });
  status.textContent = [notice, older.length ? ui.staleDraft : '', invalid ? ui.invalidDrafts : ''].filter(Boolean).join(' ');
  status.hidden = !status.textContent;
  staleDrafts.hidden = !older.length;
  staleJson.value = older.length ? JSON.stringify(older, null, 2) : '';
  discardStale.disabled = saving;
  if (saveDetail) {
    saveDetail.hidden = !detail;
    saveDetail.textContent = detail;
  }
}

function render() {
  tools.hidden = !editing;
  mode.textContent = editing ? ui.readingMode : ui.editMode;
  mode.setAttribute('aria-expanded', String(editing));
  for (const [id, line] of lines) renderLine(id, line);
  renderExport();
}

function saveDraft(saved = false) {
  try {
    if (editing || changes.size || older.length || saved) {
      sessionStorage.setItem(storageKey, JSON.stringify({ revision, editing, changes: [...changes.values()], older, saved }));
    } else {
      sessionStorage.removeItem(storageKey);
    }
    return true;
  } catch {
    notice = ui.storageUnavailable;
    return false;
  }
}

function restoreDraft() {
  changes.clear();
  older = [];
  try {
    const draft = JSON.parse(sessionStorage.getItem(storageKey));
    editing = draft?.editing === true;
    if (draft?.saved === true) notice = ui.saved;
    if (!Array.isArray(draft?.changes)) return;
    const sourceText = change => lines.get(change?.id)?.templates[change?.language];
    if (Array.isArray(draft.older)) older = draft.older.filter(change => sourceText(change) !== change?.revised);
    for (const change of draft.changes) {
      if (typeof change?.id !== 'string' || !['de', 'en'].includes(change.language)
        || typeof change.original !== 'string' || typeof change.revised !== 'string') continue;
      const current = sourceText(change);
      if (current === change.revised) continue; // An applied draft now belongs to the source.
      if (draft.revision !== revision || current !== change.original) {
        older.push({ ...change, revision: draft.revision });
        editing = true;
        continue;
      }
      changes.set(changeKey(change.id, change.language), change);
    }
    saveDraft();
  } catch {
    notice = ui.storageUnavailable;
  }
}

function update(id, line, revised) {
  const original = line.templates[language];
  const key = changeKey(id, language);
  if (revised === original) changes.delete(key);
  else changes.set(key, { id, language, original, revised });
  notice = detail = '';
  saveDraft();
  renderLine(id, line);
  renderExport();
}

for (const article of document.querySelectorAll('[data-line-id]')) {
  const { lineId, templates, parameters, recording } = article.dataset;
  if (!lines.has(lineId)) lines.set(lineId, { templates: JSON.parse(templates), occurrences: [] });
  const line = lines.get(lineId);
  const editor = article.querySelector('.editor');
  const input = editor.querySelector('textarea');
  const words = article.querySelector('.words');
  const discard = editor.querySelector('.discard');
  line.occurrences.push({
    editor, words, input, discard, recording, initial: words.textContent, parameters: JSON.parse(parameters),
    warning: editor.querySelector('.edit-error'), draftLabel: article.querySelector('.draft-label'),
    reviewLabel: editor.querySelector('.draft-review'),
  });
  input.addEventListener('input', () => update(lineId, line, input.value));
  discard.addEventListener('click', () => {
    update(lineId, line, line.templates[language]);
    input.focus();
  });
}

mode.addEventListener('click', () => {
  editing = !editing;
  saveDraft();
  render();
});

download.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([json.value], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = download.dataset.filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(json.value);
    notice = ui.copied;
  } catch {
    json.select();
    notice = ui.copyFailed;
  }
  renderExport();
});

for (const button of document.querySelectorAll('[data-copy-command]')) {
  const command = select(button.dataset.copyCommand);
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(command.textContent);
      notice = ui.commandCopied;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(command);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice = ui.commandCopyFailed;
    }
    renderExport();
  });
}

discardStale.addEventListener('click', () => {
  older = [];
  saveDraft();
  renderExport();
});

save?.addEventListener('click', async () => {
  if (save.disabled) return;
  const body = json.value;
  saving = true;
  notice = ui.saving;
  detail = '';
  render();
  try {
    const response = await fetch(save.dataset.path, {
      method: 'POST', mode: 'same-origin', redirect: 'error', credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    const result = await response.json();
    if (response.ok && result.saved === true) {
      if (saveDraft(true) || !older.length) {
        window.location.reload();
        return;
      }
      needsReload = true;
      notice = ui.savedReload;
    } else {
      notice = result.busy ? ui.saveBusy : ui.saveFailed;
      detail = typeof result.detail === 'string' ? result.detail : '';
    }
  } catch {
    notice = ui.saveFailed;
  }
  saving = false;
  render();
});

restoreDraft();
render();
mode.hidden = false;
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    if (save) window.location.reload();
    else {
      restoreDraft();
      render();
    }
  }
});
