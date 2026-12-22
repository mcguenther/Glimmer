// Review scope and explicit approval text for the planned draft. Nothing here records approval.
const buttons = [...document.querySelectorAll('[data-scope]')];
const switcher = document.querySelector('.scope-switch');

function showScope(scope) {
  for (const element of document.querySelectorAll('[data-outside-scope]')) element.hidden = Boolean(scope);
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.scope === scope));
}

if (switcher) {
  switcher.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const url = new URL(location.href);
      if (button.dataset.scope) url.searchParams.set('scope', button.dataset.scope);
      else url.searchParams.delete('scope');
      url.hash = '';
      history.replaceState(null, '', url);
      showScope(button.dataset.scope);
      window.scrollTo(0, 0);
    });
  }
  const requested = new URL(location.href).searchParams.get('scope');
  showScope(buttons.some(button => button.dataset.scope === requested) ? requested : '');
}

const form = document.querySelector('.approval fieldset');
if (form) {
  const issue = buttons.at(-1).dataset.scope;
  const notes = form.querySelector('#review-notes');
  const comment = form.querySelector('#review-comment');
  const copy = form.querySelector('#copy-review');
  const result = form.querySelector('output');
  const revision = document.querySelector('[data-revision]').dataset.revision;
  const local = form.closest('.approval').dataset.revisionState === 'local';

  function update() {
    const verdict = form.querySelector('[name="verdict"]:checked')?.value;
    // Drafts that were not saved are no part of the reviewed source.
    const unsaved = Number(document.getElementById('draft-count').textContent.replace(/\D/g, ''));
    comment.value = verdict ? [
      `Owner review of the #${issue} scenes: ${verdict}`,
      `Draft revision: ${revision}${local ? ' plus local changes' : ''}`,
      unsaved ? `Unsaved draft edits not included: ${unsaved}` : '',
      notes.value.trim() ? `\n${notes.value.trim()}` : '',
    ].filter(Boolean).join('\n') : '';
    copy.disabled = !verdict;
    result.textContent = '';
  }

  form.hidden = false;
  form.addEventListener('input', event => {
    if (event.target !== comment) update();
  });
  // Edits elsewhere on the page change the count of unsaved drafts.
  document.addEventListener('input', event => {
    if (!form.contains(event.target)) update();
  });
  copy.addEventListener('click', async () => {
    update();
    try {
      await navigator.clipboard.writeText(comment.value);
      result.textContent = 'Kopiert.';
    } catch {
      comment.select();
      result.textContent = 'Der Text ist markiert und kann manuell kopiert werden.';
    }
  });
}
