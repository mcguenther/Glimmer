import { cues, helpLevels, hintTargets, labels, spots, stages, triggers } from './labels.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);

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

export function renderReader(reader, lang, revision, worktree) {
  const ui = labels[lang];
  const local = pair => pair[lang === 'de' ? 0 : 1];
  const alternate = lang === 'de' ? 'en' : 'de';
  const alternateUrl = lang === 'de' ? './en.html' : './index.html';
  const { items, rooms } = reader.names[lang];
  const list = new Intl.ListFormat(lang);
  const piece = (dictionary, key) => dictionary[key] ? local(dictionary[key]) : key;

  function triggerText(trigger) {
    const template = triggers[trigger.event];
    if (!template) throw new Error(`Unknown dialogue trigger "${trigger.event}" at ${trigger.source}`);
    const description = interpolate(local(template), {
      target: piece(spots, trigger.interaction),
      item: items[trigger.item],
      stage: piece(stages, trigger.key ?? trigger.topic),
      level: helpLevels[trigger.level] && local(helpLevels[trigger.level]),
      hint: piece(hintTargets, trigger.target),
      example: trigger.example?.[lang],
    });
    return trigger.room ? `${description} · ${rooms[trigger.room]}` : description;
  }

  function dialogue(line, text, repeated = false, extra = false) {
    const speaker = reader.cast[line.speaker].name[lang];
    const triggerList = line.triggers.map(trigger => `<li>${escape(triggerText(trigger))}</li>`).join('');
    const sources = [...new Set(line.triggers.map(trigger => trigger.source))];
    return `
      <article class="line" data-line-id="${escape(line.id)}">
        <div class="line-meta">
          <p class="speaker speaker-${escape(line.speaker)}">${escape(speaker)}</p>
          ${repeated ? `<span class="repetition">${ui.repeated}</span>` : ''}
        </div>
        <p class="words">${escape(text)}</p>
        ${extra ? `<ul class="triggers">${triggerList}</ul>` : ''}
        <details class="source">
          <summary>${ui.details}</summary>
          <dl>
            <dt>${ui.lineId}</dt><dd><code>${escape(line.id)}</code></dd>
            <dt>${ui.source}</dt><dd><code>${escape(line.source[lang])}</code></dd>
            <dt>${ui.triggerSource}</dt>
            <dd>${sources.map(source => `<code>${escape(source)}</code>`).join('')}</dd>
          </dl>
        </details>
      </article>`;
  }

  function stageCue(cue, group) {
    // The tuning result and closing are already in the trace. Acknowledgment repeats the same beat.
    if (cue.action === 'acknowledge-tuning') return '';
    const action = group.some(event => event.result === 'solved') ? `${cue.action}-solved` : cue.action;
    if (!cues[action]) throw new Error(`Unknown playthrough cue "${action}"`);
    const target = {
      find: () => list.format(group.map(event => items[event.item])),
      inspect: () => piece(spots, cue.interaction),
      use: () => piece(spots, cue.interaction),
      take: () => items[cue.item],
      combine: () => list.format(cue.items.map(item => items[item])),
    }[action]?.();
    return `<p class="cue">${escape(interpolate(local(cues[action]), { target, item: items[cue.item] }))}</p>`;
  }

  const run = [];
  for (let index = 0; index < reader.events.length; index += 1) {
    const event = reader.events[index];
    if (event.type === 'dialogue') {
      run.push(dialogue(event.line, event.text[lang], event.repeated));
    } else if (event.action === 'enter') {
      run.push(`<h3 class="room">${escape(rooms[event.room])}</h3>`);
    } else {
      const group = adjacentCues(reader.events, index);
      run.push(stageCue(event, group));
      index += group.length - 1;
    }
  }

  return `
    <a class="skip" href="#run">${ui.skip}</a>
    <header class="masthead">
      <div class="frame bar">
        <p class="brand">${ui.workbench}</p>
        <nav class="language" aria-label="${ui.language}">
          <span lang="${lang}" aria-current="true">${lang.toUpperCase()}</span>
          <a lang="${alternate}" hreflang="${alternate}" href="${alternateUrl}" aria-label="${ui.alternateLanguage}">
            ${alternate.toUpperCase()}
          </a>
        </nav>
      </div>
    </header>
    <main class="frame">
      <div class="cover">
        <div class="intro">
          <h1>${ui.title}</h1>
          <p class="lede">${ui.runDescription}</p>
        </div>
        <div class="overview">
          <dl class="coverage">
            <div><dt>${ui.inRun}</dt><dd data-count="run">${reader.inRun}</dd></div>
            <div><dt>${ui.offRun}</dt><dd data-count="other">${reader.other.length}</dd></div>
            <div><dt>${ui.total}</dt><dd data-count="total">${reader.total}</dd></div>
          </dl>
          <p class="note">${ui.distinct}</p>
        </div>
      </div>
      <nav class="contents" aria-label="${ui.nav}">
        <a href="#run">${ui.run}</a>
        <a href="#other-dialogue">${ui.other}</a>
      </nav>
      <p class="note find">${ui.find}</p>
      <section id="run" tabindex="-1" aria-labelledby="run-title">
        <h2 id="run-title">${ui.run}</h2>
        ${run.join('')}
      </section>
      <section id="other-dialogue" aria-labelledby="other-title">
        <h2 id="other-title">${ui.other}</h2>
        <p class="lede">${ui.otherDescription}</p>
        ${reader.other.map(line => dialogue(line, line.text[lang], false, true)).join('')}
      </section>
    </main>
    <footer class="frame footer">
      ${ui.revision} <code>${escape(revision)}</code>${worktree ? ` (${ui.worktree})` : ''}
    </footer>`;
}
