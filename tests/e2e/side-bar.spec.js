import { expect, test } from './previewTest.js';
import { finishArrivalLines } from './arrivalRoute.js';
import { enter, start, startSearch } from './p1Helpers.js';

/** Owner requirement: the bar stands where the picture gets larger, and Pip's hints come in three steps with a ring. */
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const beside = [[1280, 585], [1366, 768], [1920, 950], [1920, 1080], [2560, 1080]];
const below = [[1440, 900], [1024, 768]];

/** Where the bar stands, whether it covers the picture and which of its parts are cut off or outside. */
const measure = (page, picture) => page.evaluate((selector) => {
  const bar = document.querySelector('.instrument-panel'), box = bar.getBoundingClientRect();
  const view = document.querySelector(selector).getBoundingClientRect();
  const faults = [...bar.querySelectorAll('button, li, .guide, [role=status]')].filter(el => el.offsetParent).filter((el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    return left < box.left - 1 || right > box.right + 1 || top < box.top - 1 || bottom > box.bottom + 1
      || el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2;
  }).map(el => el.textContent.trim());
  const side = box.height > box.width;
  return { side, clear: side ? box.right <= view.left + 1 : box.top >= view.bottom - 1, faults };
}, picture);

async function expectBar(page, picture) {
  for (const [sizes, side] of [[beside, true], [below, false]]) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => measure(page, picture), { message: `${width}x${height}` }).toEqual({ side, clear: true, faults: [] });
    }
  }
}

test('the bar stands left of the picture on wide windows and below it on taller ones, in corridors and rooms', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await page.getByRole('combobox').selectOption('de');
  await start(page, 'Neu starten');
  await expectBar(page, '.hall .view');
  await enter(page, 'Der Kern', 'core.first-visit');
  await startSearch(page);
  await expectBar(page, '.glimmer-scene');
});

test('hints in the airlock narrow down in three steps while the ring around Pip recharges', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await page.getByRole('combobox').selectOption('de');
  await page.getByRole('button', { name: 'Neu starten' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Neu starten' }).click();
  await finishArrivalLines(page, 'intro');
  await expectBar(page, '.vestibule-view');
  await page.setViewportSize({ width: 1366, height: 768 });
  const pip = page.locator('.pip-companion');
  const charge = () => page.locator('.pip-charge.charging').evaluate(el => Number(el.style.getPropertyValue('--charge')));
  const widths = [];
  for (const level of [0, 1, 2]) {
    await expect(pip).toBeEnabled({ timeout: 8000 });
    await pip.click();
    await expect(pip).toBeDisabled();
    expect(await charge()).toBeLessThan(50);
    await expect(page.locator('.guide .objective')).toHaveText('Pip sucht: Schraubendreher');
    const ring = page.locator(`.glimmer-hint.l${level}`);
    await expect(ring).toHaveCount(1);
    widths.push((await ring.boundingBox()).width);
    await expect(page.locator('.arrival-tool.hinted')).toHaveCount(level === 2 ? 1 : 0);
  }
  expect(widths[0]).toBeGreaterThan(widths[1]);
  expect(widths[1]).toBeGreaterThan(widths[2]);
});
