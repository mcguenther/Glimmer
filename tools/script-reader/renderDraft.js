import { draftLines, draftSource, draftTarget } from './draft.js';
import { extraItems, extraSpeakers, sceneTitles } from './draftLabels.js';
import { labels } from './labels.js';
import { escape, lineEditor, masthead, reviewTools } from './renderReader.js';

const ui = labels.de;
const list = items => items.filter(Boolean).join('');
const anchorId = (...parts) => parts.join('--').replaceAll(/[^\w-]+/g, '-');
const english = text => `<span lang="en">${escape(text)}</span>`;
const code = value => `<code>${escape(value)}</code>`;

export function renderDraftError(error) {
  return `${masthead(ui, 'draft')}
    <main>
      <div class="problems" role="alert">
        <h2>Der Entwurf kann nicht gelesen werden</h2>
        <pre>${escape(error.message)}</pre>
      </div>
    </main>`;
}

/**
 * Project the planned draft onto a readable script. Fields this renderer does not know and
 * references which lead nowhere are shown on the page instead of being dropped.
 */
export function renderDraft({ draft, notes, fixture, revision, worktree, changed = new Map(), localSavePath }) {
  const problems = [];
  const lines = new Map(draftLines(draft).map(line => [line.id, line]));
  const gameLines = fixture.dialogue.lines;
  const scenes = draft.scenes ?? [];
  const searches = new Map(scenes.flatMap(scene => (scene.searches ?? []).map(search => [search.id, { scene, search }])));
  const used = new Set();

  const items = new Map(Object.entries({ ...fixture.texts.de.items, ...extraItems }));
  for (const { search } of searches.values()) {
    for (const target of search.targets ?? []) items.set(target.id, target.label);
  }
  const itemName = id => items.get(id) ?? id;

  function problem(message) {
    problems.push(message);
    return `<p class="problem" role="note">⚠ ${escape(message)}</p>`;
  }

  /** Show everything this renderer has no place for. */
  function unknown(object, known, location) {
    const rest = Object.entries(object).filter(([key]) => !known.includes(key));
    if (!rest.length) return '';
    const names = rest.map(([key]) => key).join(', ');
    return `${problem(`Unbekannte Angaben in ${location}: ${names}`)}
      <pre class="unknown">${escape(JSON.stringify(Object.fromEntries(rest), null, 2))}</pre>`;
  }

  function speakerName(id, location) {
    const name = fixture.mission.cast[id]?.name.de ?? extraSpeakers[id];
    if (!name) problems.push(`Unbekannte Figur „${id}“ in ${location}`);
    return name ?? id;
  }

  function implementation(line) {
    const game = Object.hasOwn(gameLines, line.id) ? gameLines[line.id] : null;
    if (!game) return '';
    if (game.text.de === line.text.de) return '<span class="status built">bereits im Spiel</span>';
    return `<span class="status differs">im Spiel anders</span>
      <p class="game-text">Im Spiel steht: „${escape(game.text.de)}“</p>`;
  }

  function dialogue(id, location) {
    const line = lines.get(id);
    if (!line) return problem(`Fehlende Dialogzeile „${id}“ in ${location}`);
    used.add(id);
    const extra = unknown(draft.lines[id], ['speaker', 'text'], `Zeile ${id}`);
    return `
      <article class="line" data-line-id="${escape(id)}" data-templates="${escape(JSON.stringify(line.text))}"
        data-parameters="{}" data-recording="">
        <div class="line-meta">
          <p class="speaker speaker-${escape(line.speaker)}">${escape(speakerName(line.speaker, location))}</p>
          <span class="draft-label" hidden></span>
        </div>
        <p class="words">${escape(line.text.de)}</p>
        ${implementation(line)}
        <details class="source">
          <summary title="${ui.details}" aria-label="${ui.details}">ⓘ</summary>
          ${changed.has(id) ? `<p class="line-review">Lokal im Entwurf geändert.</p>` : ''}
          <dl>
            <dt>${ui.lineId}</dt><dd>${code(id)}</dd>
            <dt>${ui.source}</dt><dd>${code(line.source.de)}</dd>
            <dt>Figur</dt><dd>${code(line.speaker)}</dd>
          </dl>
        </details>
        ${lineEditor(ui, 'de', line.text.de, line.parameters)}
      </article>${extra}`;
  }

  const eventLink = (scene, event, text) => `<a href="#${anchorId('event', scene.id, event.id)}">${text}</a>`;
  const searchLink = id => {
    const found = searches.get(id);
    if (!found) return problem(`Unbekannte Suche „${id}“`);
    return `<a href="#${anchorId('search', id)}">Wimmelbildsuche ${code(id)}</a>`;
  };

  // Editorial notes and optional ideas sit beside the event, search or scene they refer to.
  const attached = new Map();
  function attach(anchor, html, location) {
    const scene = scenes.find(entry => entry.id === anchor.sceneId);
    const event = scene?.events?.find(entry => entry.id === anchor.eventId);
    const search = scene?.searches?.find(entry => entry.id === anchor.searchId);
    if (!scene || (anchor.eventId && !event) || (anchor.searchId && !search)) {
      problems.push(`Anker ohne Ziel in ${location}: ${JSON.stringify(anchor)}`);
      return false;
    }
    const key = event ? anchorId('event', scene.id, event.id) : search ? anchorId('search', search.id) : scene.id;
    attached.set(key, (attached.get(key) ?? '') + html);
    return true;
  }

  const issues = numbers => (numbers ?? []).map(number => `#${number}`).join(', ');
  for (const change of notes.pendingChanges) {
    const note = `
      <aside class="pending">
        <p><strong>Redaktion offen</strong> · entschieden am ${escape(change.decided)} · ${issues(change.issues)}</p>
        <p>${escape(change.text)}</p>
      </aside>`;
    for (const anchor of change.anchors) attach(anchor, note, `Redaktionsnotiz ${change.id}`);
  }

  const unplacedIdeas = [];
  for (const idea of draft.editorialOpportunities ?? []) {
    const { triggerSceneId, triggerEventId, ...anchor } = idea.anchor ?? {};
    const html = `
      <details class="idea">
        <summary>Ausbauidee, nicht umgesetzt: ${escape(idea.title)}</summary>
        <p class="note">${code(idea.id)} · Status: ${code(idea.status)} · Tickets: ${issues(idea.issues)}</p>
        <p><strong>Anlass:</strong> ${escape(idea.reason)}</p>
        <p><strong>Vorschlag:</strong> ${escape(idea.design)}</p>
        ${triggerSceneId ? `<p><strong>Ausgelöst durch:</strong> ${code(triggerSceneId)} / ${code(triggerEventId)}</p>` : ''}
        ${idea.conceptDialogue ? `
          <div class="concept">
            <p><strong>Ideenskizze, kein Spieltext.</strong> Hier nicht bearbeitbar.</p>
            ${list(idea.conceptDialogue.map(part => `<p>${escape(speakerName(part.speaker, idea.id))}: ${escape(part.text)}
              ${unknown(part, ['speaker', 'text'], idea.id)}</p>`))}
          </div>` : ''}
        <p class="note">Darstellung in der Werkbank: ${escape(idea.workbench)}</p>
        ${unknown(idea, ['id', 'status', 'anchor', 'title', 'reason', 'design', 'workbench', 'issues', 'conceptDialogue'], idea.id)}
        ${unknown(idea.anchor ?? {}, ['sceneId', 'eventId', 'searchId', 'triggerSceneId', 'triggerEventId'], idea.id)}
      </details>`;
    if (!attach(anchor, html, idea.id)) unplacedIdeas.push(html);
  }

  function grantCue(grant, location) {
    const giver = speakerName(grant.sourceSpeakerId, location);
    return `<p class="grant">⇢ ${escape(giver)} übergibt <strong>${escape(itemName(grant.itemId))}</strong>
      <span class="note">${code(grant.itemId)} · ${code(grant.mode)}</span></p>
      ${unknown(grant, ['itemId', 'sourceSpeakerId', 'afterLineId', 'mode'], location)}`;
  }

  function eventBlock(scene, event) {
    const location = `${scene.id} / ${event.id}`;
    const grants = event.itemGrants ?? [];
    const orphaned = grants.filter(grant => !(event.lines ?? []).includes(grant.afterLineId));
    const overrides = Object.entries(event.speakerDisplayOverrides ?? {});
    const key = anchorId('event', scene.id, event.id);
    return `
      <section class="event" id="${key}">
        <p class="when"><strong>Wann:</strong> ${english(event.trigger)} <span class="note">${code(event.id)}</span></p>
        ${event.stageDirection ? `<p class="cue">${english(event.stageDirection)}</p>` : ''}
        ${list(overrides.map(([speaker, name]) => `<p class="note">Im Spiel erscheint ${code(speaker)} als „${escape(name)}“.</p>`))}
        ${list((event.lines ?? []).map(id => dialogue(id, location)
          + list(grants.filter(grant => grant.afterLineId === id).map(grant => grantCue(grant, location)))))}
        ${list(orphaned.map(grant => problem(`Übergabe in ${location} folgt auf keine Zeile des Ereignisses: „${grant.afterLineId}“`)
          + grantCue(grant, location)))}
        ${event.effect ? `<p class="effect"><strong>Folge:</strong> ${english(event.effect)}</p>` : ''}
        ${event.opensSearch ? `<p class="effect"><strong>Startet:</strong> ${searchLink(event.opensSearch)}</p>` : ''}
        ${event.prototypeFallback ? `<p class="effect"><strong>Ersatz im Prototyp:</strong> ${english(event.prototypeFallback)}</p>` : ''}
        ${event.note ? `<p class="note">${english(event.note)}</p>` : ''}
        ${attached.get(key) ?? ''}
        ${unknown(event, ['id', 'trigger', 'lines', 'effect', 'stageDirection', 'note', 'itemGrants', 'opensSearch',
          'prototypeFallback', 'speakerDisplayOverrides'], location)}
      </section>`;
  }

  function searchBlock(scene, search) {
    const key = anchorId('search', search.id);
    const completion = scene.events?.find(event => event.id === search.onCompleteEventId);
    return `
      <section class="search" id="${key}">
        <h4>Wimmelbildsuche · ${(search.targets ?? []).length} ${search.targets?.length === 1 ? 'Ziel' : 'Ziele'}</h4>
        <p class="note">${code(search.id)}</p>
        <ul class="targets">
          ${list((search.targets ?? []).map(target => `<li>${escape(target.label)} <span class="note">${code(target.id)}</span>
            ${unknown(target, ['id', 'label'], search.id)}</li>`))}
        </ul>
        ${search.completionReward ? `<p><strong>Ergebnis:</strong> ${escape(itemName(search.completionReward))}
          <span class="note">${code(search.completionReward)}</span></p>` : ''}
        ${search.onCompleteEventId ? (completion
          ? `<p><strong>Nach Abschluss:</strong> ${eventLink(scene, completion, code(completion.id))}</p>`
          : problem(`Unbekanntes Abschlussereignis „${search.onCompleteEventId}“ in ${search.id}`)) : ''}
        ${search.note ? `<p class="note">${english(search.note)}</p>` : ''}
        ${attached.get(key) ?? ''}
        ${unknown(search, ['id', 'targets', 'completionReward', 'onCompleteEventId', 'note'], search.id)}
      </section>`;
  }

  function conversationBlock(scene, conversation) {
    const nodes = conversation.nodes ?? {};
    const nodeKey = node => anchorId('node', conversation.id, node);
    const next = choice => {
      if (choice.next === null) return '<p class="next">→ Gespräch endet</p>';
      if (!Object.hasOwn(nodes, choice.next)) return problem(`Unbekannter Gesprächsknoten „${choice.next}“ in ${conversation.id}`);
      return `<p class="next">→ <a href="#${nodeKey(choice.next)}">zurück zur Auswahl ${code(choice.next)}</a></p>`;
    };
    return `
      <section class="conversation">
        <h4>Gespräch mit Auswahl</h4>
        <p class="note">${code(conversation.id)} · Beginn bei ${code(conversation.start)}</p>
        ${Object.hasOwn(nodes, conversation.start) ? '' : problem(`Unbekannter Startknoten „${conversation.start}“ in ${conversation.id}`)}
        ${conversation.note ? `<p class="note">${english(conversation.note)}</p>` : ''}
        ${list(Object.entries(nodes).map(([name, node]) => `
          <div class="node" id="${nodeKey(name)}">
            <p class="note">Auswahl ${code(name)}</p>
            ${node.line ? dialogue(node.line, conversation.id) : ''}
            <ol class="options">
              ${list((node.choices ?? []).map(choice => `
                <li>
                  <p class="note">${code(choice.id)}</p>
                  ${choice.when ? `<p class="when"><strong>Nur wenn:</strong> ${english(choice.when)}</p>` : ''}
                  ${dialogue(choice.line, conversation.id)}
                  <div class="response">
                    ${choice.response?.length
                      ? list(choice.response.map(id => dialogue(id, conversation.id)))
                      : '<p class="note">Keine gesprochene Antwort.</p>'}
                  </div>
                  ${choice.effect ? `<p class="effect"><strong>Folge:</strong> ${english(choice.effect)}</p>` : ''}
                  ${next(choice)}
                  ${unknown(choice, ['id', 'line', 'response', 'next', 'when', 'effect'], conversation.id)}
                </li>`))}
            </ol>
            ${unknown(node, ['line', 'choices'], conversation.id)}
          </div>`))}
        ${unknown(conversation, ['id', 'start', 'nodes', 'note'], conversation.id)}
      </section>`;
  }

  function hintBlock(hint) {
    return `
      <section class="hints">
        <h4>Hinweise auf Nachfrage, schrittweise</h4>
        <p class="when"><strong>Wann:</strong> ${english(hint.when)} <span class="note">${code(hint.id)}</span></p>
        ${list((hint.lines ?? []).map(id => dialogue(id, hint.id)))}
        ${unknown(hint, ['id', 'when', 'lines'], hint.id)}
      </section>`;
  }

  const scope = notes.scopes[0];
  for (const id of scope.scenes) {
    if (!scenes.some(scene => scene.id === id)) problems.push(`Unbekannte Szene „${id}“ im Umfang von #${scope.issue}`);
  }
  const inScope = scene => scope.scenes.includes(scene.id);
  const outside = scene => inScope(scene) ? '' : ' data-outside-scope';

  const script = scenes.map((scene, index) => {
    // A search is read just before the event which completes it.
    const pending = new Set(scene.searches ?? []);
    const events = (scene.events ?? []).map(event => {
      const before = [...pending].filter(search => search.onCompleteEventId === event.id
        || event.trigger?.includes(search.id));
      before.forEach(search => pending.delete(search));
      return list(before.map(search => searchBlock(scene, search))) + eventBlock(scene, event);
    });
    const number = String(index + 1).padStart(2, '0');
    return `
      <section class="scene" id="${escape(scene.id)}"${outside(scene)}>
        <h3 class="room"><span>Szene ${number}${inScope(scene) ? ` · #${scope.issue}` : ''}</span>${escape(sceneTitles[scene.id] ?? scene.id)}</h3>
        <p class="note">${code(scene.id)} · Ort: ${code(scene.location)}</p>
        ${scene.note ? `<p class="note">${english(scene.note)}</p>` : ''}
        ${attached.get(scene.id) ?? ''}
        ${list(events)}
        ${list([...pending].map(search => searchBlock(scene, search)))}
        ${list((scene.conversations ?? []).map(conversation => conversationBlock(scene, conversation)))}
        ${list((scene.hints ?? []).map(hintBlock))}
        ${unknown(scene, ['id', 'location', 'events', 'searches', 'conversations', 'hints', 'note'], scene.id)}
      </section>`;
  });

  function itemIndex() {
    const rows = [...items.keys()].map(id => {
      const mention = new RegExp(`(?<![\\w-])${id}(?![\\w-])`);
      const received = [];
      const appears = [];
      for (const scene of scenes) {
        const title = escape(sceneTitles[scene.id] ?? scene.id);
        for (const search of scene.searches ?? []) {
          if (search.completionReward === id) received.push(`${title}: Ergebnis der ${searchLink(search.id)}`);
        }
        for (const event of scene.events ?? []) {
          for (const grant of event.itemGrants ?? []) {
            if (grant.itemId === id) received.push(`${title}: Übergabe durch ${escape(speakerName(grant.sourceSpeakerId, event.id))},
              ${eventLink(scene, event, code(event.id))}`);
          }
          if (mention.test(`${event.trigger ?? ''} ${event.effect ?? ''}`)) {
            appears.push(`<li>${title}: ${eventLink(scene, event, english(event.trigger))}</li>`);
          }
        }
      }
      if (!received.length && !appears.length) return '';
      return `
        <dt>${escape(itemName(id))} <span class="note">${code(id)}</span></dt>
        <dd>${list(received.map(text => `<p><strong>Erhalten:</strong> ${text}</p>`))}
          ${appears.length ? `<ul>${list(appears)}</ul>` : ''}</dd>`;
    });
    return list(rows);
  }

  const index = itemIndex();
  const orphans = [...lines.keys()].filter(id => !used.has(id));
  const orphanBlock = orphans.length ? `
    <section class="scene" data-outside-scope>
      <h3 class="room">Zeilen ohne Szene</h3>
      ${problem(`${orphans.length} Zeilen sind keiner Szene zugeordnet.`)}
      ${list(orphans.map(id => dialogue(id, 'Zeilen ohne Szene')))}
    </section>` : '';
  const rootExtra = unknown(draft, ['status', 'language', 'source', 'objectives', 'lines', 'scenes', 'editorialOpportunities'], draftSource);
  const filename = `glimmer-draft-${revision.slice(0, 12)}.json`;
  const messages = [...new Set(problems)];

  return `
    <a class="skip" href="#script">${ui.skip}</a>
    ${masthead(ui, 'draft')}
    <aside class="rail">
      <p class="planned-badge">Geplant, nicht im Spiel</p>
      <div class="scope-switch" role="group" aria-label="Umfang" hidden>
        <button type="button" data-scope="" aria-pressed="true">Ganzer Akt I</button>
        <button type="button" data-scope="${escape(scope.id)}" aria-pressed="false">Nur #${scope.issue}</button>
      </div>
      ${reviewTools({ ui, revision, filename, localSavePath,
        saveHelp: `Speichert die deutschen Änderungen in ${draftSource}. Das Spiel ändert sich dadurch nicht.` })}
      <nav class="contents" aria-label="${ui.nav}">
        <a href="#script">Überblick</a>
        ${list(scenes.map((scene, position) => `<a href="#${escape(scene.id)}"${outside(scene)}>
          <span>${String(position + 1).padStart(2, '0')}</span> ${escape(sceneTitles[scene.id] ?? scene.id)}</a>`))}
        <a href="#approval">Freigabe #${scope.issue}</a>
      </nav>
    </aside>
    <main>
      <section id="script" class="intro" tabindex="-1">
        <h2>Akt I · Geplanter Entwurf</h2>
        <p class="planned-notice"><strong>Dies ist ein redaktioneller Entwurf, kein geprüfter Spieldurchlauf.</strong>
          Die Reihenfolge ist eine Lesereihenfolge und kein vorgeschriebener Weg. Zeilen, die schon im Spiel sind, sind markiert.
          Bedingungen, Folgen und Notizen stehen im Original auf Englisch.</p>
        <p class="note">${code(draft.status)} · Sprache: ${code(draft.language)} · ${english(draft.source)}</p>
        ${messages.length ? `
          <div class="problems" role="alert">
            <p><strong>${messages.length} ${messages.length === 1 ? 'Problem' : 'Probleme'} im Entwurf</strong></p>
            <ul>${list(messages.map(message => `<li>${escape(message)}</li>`))}</ul>
          </div>` : ''}
        ${rootExtra}
        <p><strong>Ziele:</strong></p>
        <ul>${list(Object.entries(draft.objectives ?? {}).map(([id, text]) => `<li>${escape(text)} <span class="note">${code(id)}</span></li>`))}</ul>
        <div class="scope-summary">
          <h4>#${scope.issue}: ${escape(scope.title)}</h4>
          <ul>${list(scope.summary.map(text => `<li>${escape(text)}</li>`))}</ul>
          <p><a href="#approval">Zur Freigabe</a></p>
        </div>
        ${list(notes.pendingChanges.map(change => `<aside class="pending">
          <p><strong>Redaktion offen</strong> · ${issues(change.issues)}</p><p>${escape(change.text)}</p></aside>`))}
        <details class="item-index">
          <summary>Gegenstände: woher sie kommen und wo sie gebraucht werden</summary>
          <dl>${index}</dl>
        </details>
      </section>
      ${list(script)}
      ${orphanBlock}
      ${unplacedIdeas.length ? `<section data-outside-scope>${list(unplacedIdeas)}</section>` : ''}
      <section id="approval" class="approval" data-revision-state="${worktree ? 'local' : 'clean'}">
        <h3 class="room">Freigabe #${scope.issue}</h3>
        <p>Lesen, Bearbeiten und Speichern sind keine Freigabe. Wähle ausdrücklich und füge den Text als Kommentar in
          <a href="https://github.com/mcguenther/Glimmer/issues/${scope.issue}">Ticket #${scope.issue}</a> ein.</p>
        <fieldset hidden>
          <legend>Deine Entscheidung</legend>
          <label><input type="radio" name="verdict" value="APPROVED"> Die Szenen sind freigegeben</label>
          <label><input type="radio" name="verdict" value="CHANGES REQUESTED"> Noch nicht, erst Korrekturen</label>
          <label>Anmerkungen<textarea id="review-notes" rows="4"></textarea></label>
          <label>Text für das Ticket<textarea id="review-comment" rows="6" readonly></textarea></label>
          <button type="button" id="copy-review" disabled>Text kopieren</button>
          <output></output>
        </fieldset>
      </section>
    </main>
    <footer class="frame footer" data-revision="${escape(revision)}" data-target="${draftTarget}">
      ${ui.revision} <code>${escape(revision)}</code>${worktree ? ` (${ui.worktree})` : ''} · ${draftSource}
    </footer>`;
}
