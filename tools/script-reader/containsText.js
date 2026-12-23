/** Whether a passage names the term in its speaker, words or trigger. Expects the term in lower case. */
export function containsText(article, term) {
  return ['.speaker', '.words', ':scope > .triggers'].some(selector =>
    article.querySelector(selector)?.textContent.toLocaleLowerCase(document.documentElement.lang).includes(term));
}
