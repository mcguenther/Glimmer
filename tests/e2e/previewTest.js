import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

/**
 * The preview changes places through a short transition, during which the page takes no clicks. Specs about
 * something else change places at once, as a browser without view transitions does; p1-travel.spec.js covers
 * the transitions themselves. Preview specs import `test` from here. A context that a spec opens itself needs
 * `instantPlaces` too.
 */
export const instantPlaces = (context) => context.addInitScript(() => { document.startViewTransition = undefined; });

export const test = base.extend({
  context: async ({ context }, use) => {
    await instantPlaces(context);
    await use(context);
  },
});
