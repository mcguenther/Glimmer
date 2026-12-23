import { corridor } from '../playtest-p1/arrival.js';
import { upperCorridor } from '../playtest-p1/lowerDeck.js';
import { gameUrl } from '../playtest-p1/passages.js';
import { passageUi } from '../playtest-p1/passageText.js';
import { cues, helpLevels, hintTargets, labels, spots, stages, triggers } from './labels.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);

function interpolate(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}

function adjacentCues(events, start) {
  const cue = events[start];
  if (!['find', 'tune', 'wire'].includes(cue.action)) return [cue];
  let end = start + 1;
  while (events[end]?.type === 'cue' && events[end].action === cue.action) end += 1;
  return events.slice(start, end);
}

export function lineEditor(ui, lang, original, parameters = []) {
  return `
        <details class="editor" hidden>
          <summary title="${ui.editText}" aria-label="${ui.editText}">✎</summary>
          <div class="edit-fields">
            <p class="note">${ui.original} · ${lang.toUpperCase()}</p>
            <p class="original" lang="${lang}">${escape(original)}</p>
            <label>${ui.revised} · ${lang.toUpperCase()}
              <textarea rows="2" lang="${lang}"></textarea>
            </label>
            ${parameters.length ? `<p class="note">${escape(ui.placeholders(parameters.map(key => `{${key}}`).join(', ')))}</p>` : ''}
            <p class="edit-error" aria-live="polite" hidden></p>
            <p class="line-review draft-review" hidden></p>
            <button type="button" class="discard" hidden>${ui.discard}</button>
          </div>
        </details>`;
}

export function masthead(ui, view, language = '') {
  const tab = (id, href, text) => `<a href="${href}"${view === id ? ' aria-current="page"' : ''}>${text}</a>`;
  return `
    <header class="masthead">
      <div class="frame bar">
        <h1><span class="brand">✦ Glimmer</span> <span class="page-title">${ui.title}</span></h1>
        <nav class="views" aria-label="${ui.views}">
          ${tab('game', ui.gameUrl, ui.gameView)}
          ${tab('draft', './draft.html', ui.draftView)}
        </nav>
        <button type="button" id="edit-mode" aria-expanded="false" aria-controls="edit-tools" hidden>${ui.editMode}</button>
        ${language}
      </div>
    </header>`;
}

export function reviewTools({ ui, revision, filename, localSavePath, saveHelp = ui.saveHelp, filters = '' }) {
  const command = `python3 tools/script-reader/apply_dialogue_edits.py "$HOME/Downloads/${filename}"`;

  function commandBlock(id, instructions, command, copyLabel) {
    return `
      <p class="note">${instructions}</p>
      <pre class="export-command" id="${id}"><code>${escape(command)}</code></pre>
      <button type="button" data-copy-command="${id}">${copyLabel}</button>`;
  }

  return `
      <form role="search" hidden>
        <input type="search" aria-label="${ui.search}" placeholder="${ui.search}">
        <output></output>
        <button aria-label="${ui.next}">↓</button>
      </form>${filters}
      <div id="edit-tools" hidden>
        <p class="note">${ui.editHelp}</p>
        <button type="button" id="next-change" hidden></button>
        ${localSavePath ? `
          <div class="export-actions"><button type="button" id="save-draft" data-path="${escape(localSavePath)}" disabled>${ui.save}</button></div>
          <p class="note">${saveHelp}</p>` : ''}
        <details id="export-draft">
          <summary>${ui.draftExport} <span id="draft-count"></span></summary>
          <label>${ui.json}<textarea id="draft-json" rows="4" readonly></textarea></label>
          <div class="export-actions">
            <button type="button" id="download-draft" data-filename="${escape(filename)}" disabled>${ui.download}</button>
            <button type="button" id="copy-draft" disabled>${ui.copy}</button>
          </div>
          <p class="note">${ui.checkout} <code>${escape(revision)}</code>. ${ui.applyPrerequisites}
            ${ui.setup} <code>npm ci</code>.</p>
          <p class="note">${ui.downloadPath}</p>
          ${commandBlock('review-command', ui.reviewCommand, command, ui.copyReview)}
          ${commandBlock('apply-command', ui.applyCommand, `${command} --apply`, ui.copyApply)}
          ${localSavePath ? '' : `<p class="note">${ui.localReader} <code>npm run dev:reader</code>. ${ui.localReaderOpen}
            <a href="http://localhost:4402/">http://localhost:4402/</a>.</p>`}
        </details>
        <p class="note" id="edit-status" role="status" hidden></p>
        ${localSavePath ? '<pre id="save-detail" lang="en" hidden></pre>' : ''}
        <details id="stale-drafts" hidden>
          <summary>${ui.staleSummary}</summary>
          <p class="note">${ui.staleHelp}</p>
          <label>${ui.staleSummary}<textarea id="stale-json" rows="4" readonly></textarea></label>
          <button type="button" id="discard-stale">${ui.discardStale}</button>
        </details>
      </div>`;
}

export function renderReader(reader, lang, revision, worktree, changedLanguages = new Map(), localSavePath) {
  const ui = labels[lang];
  const local = pair => pair[lang === 'de' ? 0 : 1];
  const alternate = lang === 'de' ? 'en' : 'de';
  const alternateUrl = lang === 'de' ? './en.html' : './index.html';
  const { items, rooms } = reader.names[lang];
  const list = new Intl.ListFormat(lang);
  const piece = (dictionary, key) => dictionary[key] ? local(dictionary[key]) : key;
  const filename = `glimmer-dialogue-${revision.slice(0, 12)}.json`;
  function triggerText(trigger) {
    const template = triggers[trigger.event];
    if (!template) throw new Error(`Unknown dialogue trigger "${trigger.event}" at ${trigger.source}`);
    const description = interpolate(local(template), {
      target: piece(spots, trigger.interaction),
      item: items[trigger.itemId ?? trigger.item],
      items: trigger.items?.map(id => items[id]).join(' + '),
      name: reader.cast[trigger.speaker]?.name[lang],
      giver: reader.cast[trigger.sourceSpeakerId]?.name[lang],
      stage: piece(stages, trigger.key ?? trigger.topic),
      level: helpLevels[trigger.level] && local(helpLevels[trigger.level]),
      hint: piece(hintTargets, trigger.target),
      example: trigger.example?.[lang],
    });
    return trigger.room ? `${description} · ${rooms[trigger.room]}` : description;
  }

  const entryUi = passageUi[lang];
  /** The link into the game at the end of a line, and what it leads to under ID and source. */
  function gameEntry({ number, lineId, reason, steps, follows }, id) {
    if (lineId !== id) throw new Error(`Passage ${number}: expected ${id}, planned ${lineId}`);
    if (reason) {
      const text = `${entryUi.unsupported}. ${entryUi.problems[reason]}`;
      return {
        link: `<span class="play unsupported" role="img" title="${escape(text)}" aria-label="${escape(text)}">▷</span>`,
        details: `<p>${escape(text)}</p>`,
      };
    }
    const query = new URLSearchParams({ passage: number, v: reader.version, lang });
    const left = [...steps[lang], ...(follows && steps[lang].length ? [entryUi.follows] : [])];
    const title = [entryUi.play, ...(left.length ? left : [entryUi.now])].join(' · ');
    return {
      link: `<a class="play" href="${escape(`${gameUrl}?${query}`)}" title="${escape(title)}" aria-label="${entryUi.play}">▶</a>`,
      details: left.length ? `<ol>${left.map(step => `<li>${escape(step)}</li>`).join('')}</ol>` : `<p>${entryUi.now}</p>`,
    };
  }

  let occurrence = 0;
  let previousContext;
  function dialogue(line, text, options = {}) {
    const { repeated, extra, parameters = {}, section, rooms: lineRooms } = options;
    const speaker = reader.cast[line.speaker].name[lang];
    const triggerList = [...new Set(line.triggers.map(triggerText))].map(description => `<li>${escape(description)}</li>`).join('');
    const sharedContext = extra && triggerList === previousContext;
    previousContext = extra ? triggerList : undefined;
    const handovers = line.triggers.filter(trigger => trigger.event === 'dialogue-handover');
    const sources = [...new Set(line.triggers.map(trigger => trigger.source))];
    const changed = changedLanguages.get(line.id) ?? [];
    const edited = changed.map(language => language.toUpperCase()).join(', ');
    const recording = line.recording[lang];
    const entry = gameEntry(reader.entries[occurrence], line.id);
    return `
      <article id="passage-${++occurrence}" class="line" data-line-id="${escape(line.id)}"
        data-speaker="${escape(line.speaker)}" data-rooms="${escape(lineRooms.join(' '))}" data-section="${section}"
        data-templates="${escape(JSON.stringify(line.text))}"
        data-parameters="${escape(JSON.stringify(parameters))}" data-recording="${recording ?? ''}">
        ${extra ? `<ul class="triggers${sharedContext ? ' shared' : ''}">${triggerList}</ul>` : ''}
        <div class="line-meta">
          <p class="speaker speaker-${escape(line.speaker)}">${escape(speaker)}</p>
          ${repeated ? `<span class="repetition">${ui.repeated}</span>` : ''}
          <span class="draft-label" hidden>${ui.draft} · ${lang.toUpperCase()}</span>
          <button type="button" class="in-context" title="${ui.readInContext}" hidden>${ui.inContext}</button>
        </div>
        <p class="words">${escape(text)}</p>
        ${entry.link}
        <details class="source">
          <summary title="${ui.details}" aria-label="${ui.details}">ⓘ</summary>
          ${edited ? `<p class="line-review">${escape(ui.sourceReview(edited, changed.length === 1 ? (changed[0] === 'de' ? 'EN' : 'DE') : null))}</p>` : ''}
          ${recording === 'missing' || recording === 'stale' ? `<p class="line-review">${ui[recording]}</p>` : ''}
          ${extra && !sharedContext ? '' : `<ul class="triggers">${triggerList}</ul>`}
          <dl>
            <dt>${entryUi.play}</dt><dd>${entry.details}</dd>
            <dt>${ui.lineId}</dt><dd><code>${escape(line.id)}</code></dd>
            <dt>${ui.source}</dt><dd><code>${escape(line.source[lang])}</code></dd>
            <dt>${ui.triggerSource}</dt>
            <dd>${sources.map(source => `<code>${escape(source)}</code>`).join('')}</dd>
            ${handovers.map(({ eventId }) => `<dt>${ui.handoverEvent}</dt><dd><code>${escape(eventId)}</code></dd>`).join('')}
          </dl>
        </details>
        ${lineEditor(ui, lang, line.text[lang], line.parameters)}
      </article>`;
  }

  function stageCue(cue, group) {
    // The tuning result and closing are already in the trace. Acknowledgment repeats the same beat.
    if (cue.action === 'choose-reply') return `<p class="choice">${ui.chosen}</p>`;
    if (cue.action === 'start' || cue.action === 'acknowledge-tuning') return '';
    const action = group.some(event => event.result === 'solved') ? `${cue.action}-solved` : cue.action;
    if (!cues[action]) throw new Error(`Unknown playthrough cue "${action}"`);
    const target = {
      find: () => list.format(group.map(event => items[event.item])),
      inspect: () => piece(spots, cue.interaction),
      use: () => piece(spots, cue.interaction),
      take: () => items[cue.item],
      combine: () => list.format(cue.items.map(item => items[item])),
    }[action]?.();
    return `<p class="cue">${escape(interpolate(local(cues[action]), { target, item: items[cue.item], speaker: reader.cast[cue.speaker]?.name[lang] }))}</p>`;
  }

  const run = [];
  const scenes = [];
  const sections = [];
  const visits = {};
  let room;
  function startScene(id) {
    const number = String(scenes.length + 1).padStart(2, '0');
    room = id;
    visits[room] = (visits[room] ?? 0) + 1;
    const again = visits[room] > 1 ? ui.visit(visits[room]) : '';
    const name = escape(rooms[room]);
    sections.push({ id: `scene-${number}`, label: [number, rooms[room], again].filter(Boolean).join(' · ') });
    scenes.push(`<a href="#scene-${number}"><span>${number}</span> ${name}</a>`);
    run.push(`<h3 class="room" id="scene-${number}"><span>${ui.scene} ${number}${again && ` · ${again}`}</span>${name}</h3>`);
  }
  for (let index = 0; index < reader.events.length; index += 1) {
    const event = reader.events[index];
    // Something that happens elsewhere, such as at the lift after leaving a room, starts a scene of its own.
    if (event.action !== 'enter' && event.room && room && event.room !== room) startScene(event.room);
    if (event.type === 'dialogue') {
      run.push(dialogue(event.line, event.text[lang], {
        repeated: event.repeated, parameters: event.parameters?.[lang], section: sections.at(-1).id, rooms: [room],
      }));
    } else if (event.action === 'enter') startScene(event.room);
    else {
      const group = adjacentCues(reader.events, index);
      run.push(stageCue(event, group));
      if (event.action === 'lift') startScene(event.to === 'upper' ? upperCorridor : corridor);
      index += group.length - 1;
    }
  }

  const other = reader.other.map(line => dialogue(line, line.text[lang], {
    extra: true, section: 'other-dialogue', rooms: reader.rooms[line.id],
  }));

  // Only speakers and rooms with at least one line can be chosen.
  const spoken = new Set([...reader.events.filter(event => event.type === 'dialogue').map(event => event.line), ...reader.other]
    .map(line => line.speaker));
  const placed = new Set([...Object.keys(visits), ...Object.values(reader.rooms).flat()]);
  const option = (value, label) => `<option value="${escape(value)}">${escape(label)}</option>`;
  const choice = (name, options) => `
        <label>${ui[name]} <select name="${name}" aria-label="${ui[name]}">${option('', ui.all)}${options}</select></label>`;
  const filters = `
      <form id="script-filters" aria-label="${ui.filters}" hidden>
        ${choice('speaker', [...spoken].map(id => option(id, reader.cast[id].name[lang])).join(''))}
        ${choice('room', [...placed].map(id => option(id, rooms[id])).join('') + option('none', ui.noRoom))}
        ${choice('section', `${option('run', ui.wholeRun)}${sections.map(({ id, label }) => option(id, label)).join('')}
          ${option('other-dialogue', ui.other)}`)}
        <div id="filter-result" hidden>
          <output></output>
          <button type="reset">${ui.clearFilters}</button>
        </div>
      </form>`;

  return `
    <a class="skip" href="#run">${ui.skip}</a>
    ${masthead(ui, 'game', `<nav class="language" aria-label="${ui.language}">
          <span lang="${lang}" aria-current="true">${lang.toUpperCase()}</span>
          <a lang="${alternate}" hreflang="${alternate}" href="${alternateUrl}" aria-label="${ui.alternateLanguage}">
            ${alternate.toUpperCase()}
          </a>
        </nav>`)}
    <aside class="rail">
      ${reviewTools({ ui, revision, filename, localSavePath, filters })}
      <nav class="contents" aria-label="${ui.nav}">
        <a href="#run">${ui.run}</a>
        ${scenes.join('')}
        <a href="#other-dialogue">${ui.other}</a>
      </nav>
      <details class="overview">
        <summary>${ui.overview}</summary>
        <p>${ui.runDescription}</p>
        <dl class="coverage">
          <div><dt>${ui.inRun}</dt><dd data-count="run">${reader.inRun}</dd></div>
          <div><dt>${ui.offRun}</dt><dd data-count="other">${reader.other.length}</dd></div>
          <div><dt>${ui.total}</dt><dd data-count="total">${reader.total}</dd></div>
        </dl>
        <p class="note">${ui.distinct}</p>
        <p class="note">${ui.find}</p>
        <p class="note">${ui.playHelp} <code>npm run dev:reader</code>.</p>
      </details>
    </aside>
    <main>
      <section id="run" tabindex="-1" aria-labelledby="run-title">
        <h2 id="run-title">${ui.run}</h2>
        ${run.join('')}
      </section>
      <section id="other-dialogue" aria-labelledby="other-title">
        <h2 id="other-title">${ui.other}</h2>
        <p class="lede">${ui.otherDescription}</p>
        ${other.join('')}
      </section>
      <section id="no-matches" hidden>
        <h2>${ui.noMatches}</h2>
        <p class="lede">${ui.noMatchesHelp}</p>
        <button type="reset" form="script-filters">${ui.clearFilters}</button>
      </section>
      <div id="context-bar" hidden>
        <p>${ui.contextNote}</p>
        <button type="button">← ${ui.backToMatches}</button>
      </div>
    </main>
    <footer class="frame footer" data-revision="${escape(revision)}">
      ${ui.revision} <code>${escape(revision)}</code>${worktree ? ` (${ui.worktree})` : ''}
    </footer>`;
}
