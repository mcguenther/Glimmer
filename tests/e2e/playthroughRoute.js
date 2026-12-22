import { expect } from '@playwright/test';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { generate, isSolved, rotateTile } from '../../src/engine/minigames/conduits.js';
import { PARAMS } from '../../src/engine/minigames/tuning.js';
import { cell, corridor, scanner, vestibule } from '../../tools/playtest-p1/arrival.js';
import { finishArrivalLines } from './arrivalRoute.js';

export const { fixture } = loadFixture();
const { goal, echo, transfer, circuit, recipe, rooms } = fixture;
const prerequisite = {
  [goal.room]: 'Reach the lower corridor.',
  [echo.room]: 'Reach the lower corridor.',
  [transfer.source]: 'Recover the memory and take the lift to the upper deck.',
  [transfer.room]: 'Recover the memory and take the lift to the upper deck.',
  [circuit.room]: 'Recover the focusing prism on the Observation Deck and return to the upper corridor.',
};

const step = (action, requires, details = {}) => ({ action, requires, ...details });
const enter = room => step('enter', prerequisite[room], { room });
const leave = room => step('leave', 'Enter the room before leaving it.', { room });
const find = (room, item) => step('find', 'Enter the room and expose the item before collecting it.', { room, item });
const finds = (room, items = rooms[room].items) => items.map(({ id }) => find(room, id));
const spot = (action, room, interaction, requires, details) => step(action, requires, { room, interaction, ...details });
const select = item => step('take', 'Earn the item and open the tool case before taking it.', { item });

function circuitTurns() {
  let board = generate(circuit.grid);
  const steps = [];
  for (const [r, row] of board.solution.entries()) {
    for (const [c, target] of row.entries()) {
      while (board.tiles[r][c] !== target) {
        board = rotateTile(board, r, c);
        steps.push(step('wire', 'Install the lens and open the unsolved circuit.', { room: circuit.room, tile: { r, c } }));
        if (isSolved(board)) return steps;
      }
    }
  }
  throw new Error('The configured circuit has no unsolved route to replay.');
}

const clue = spot('inspect', goal.room, goal.interaction, 'Clear all three cover objects to expose the song console.');

export const playthroughRoute = [
  step('start', 'Open the fresh-start launcher.'),
  step('search', 'Finish Pip’s introduction.', { room: vestibule }),
  ...fixture.arrival.tools.map(tool => find(vestibule, tool.id)),
  step('arrival-line', 'Let Pip explain where the cell was.', { phase: 'found' }),
  select(cell),
  spot('use', vestibule, scanner, 'Take the scanner cell from the case and use it on Pip.', { item: cell }),
  step('arrival-line', 'Complete the visitor registration.', { phase: 'registered' }),
  step('enter', 'Register with Pip and open the vestibule hatch.', { room: corridor }),
  step('arrival-line', 'Hear the ship’s reason for asking for help.', { phase: 'welcome' }),
  step('talk-ship', 'Open the optional conversation in the lower corridor.'),
  step('choose-reply', 'Ask Pip about tempting the crew with cake.', { choice: 'cake', number: 3 }),
  step('choose-reply', 'Finish talking and explore the ship.', { choice: 'start', number: 3 }),
  enter(goal.room),
  step('search', 'Enter the Core and open its console cover.', { room: goal.room }),
  ...finds(goal.room),
  clue,
  clue,
  leave(goal.room),
  enter(echo.room),
  step('hint', 'Start the Cabinet search to ask Pip for a target.', { room: echo.room }),
  ...finds(echo.room),
  leave(echo.room),
  enter(goal.room),
  select(goal.needs),
  spot('use', goal.room, goal.interaction, 'Clear the console cover and take the tuning fork from the case.', { item: goal.needs }),
  spot('open-tuning', goal.room, goal.interaction, 'Install the tuning fork before opening the tuning panel.'),
  ...PARAMS.map((parameter, index) => step('tune', 'Install the tuning fork and open the unsolved tuning panel.', { room: goal.room, parameter, index })),
  step('close-tuning', 'Match the reference wave to enable Continue.', { room: goal.room }),
  leave(goal.room),
  enter(echo.room),
  find(echo.room, echo.item),
  step('wait-for-memory', 'Collect the winding key and let the memory finish.'),
  leave(echo.room),
  step('lift', 'Recover the memory and return to the corridor.', { to: 'upper' }),
  enter(transfer.source),
  // The actual Start fresh button uses the compact three-find Arboretum.
  ...finds(transfer.source, rooms[transfer.source].items.slice(0, 3)),
  leave(transfer.source),
  enter(transfer.room),
  select(transfer.needs),
  spot('use', transfer.room, transfer.interaction, 'Bring the lantern bloom into the Observation Deck.', { item: transfer.needs }),
  find(transfer.room, transfer.target),
  leave(transfer.room),
  enter(circuit.room),
  ...finds(circuit.room),
  step('combine', 'Keep the monocle and recover the focusing prism before combining them.', { room: circuit.room, items: recipe.inputs }),
  select(recipe.output),
  spot('use', circuit.room, circuit.interaction, 'Clear the workbench, assemble the lens and take it from the case.', { item: recipe.output }),
  spot('open-circuit', circuit.room, circuit.interaction, 'Install the resonance lens before opening the circuit.'),
  ...circuitTurns(),
  step('wait-for-reply', 'Connect the circuit and let the automatic finale reach Pip’s final reply.'),
];

export async function collectPlaythroughEvents(page) {
  await page.addInitScript(() => {
    window.playthroughEvents = [];
    document.addEventListener('glimmer:playthrough', event => {
      window.playthroughEvents.push(structuredClone(event.detail));
    });
  });
}

export const readPlaythroughEvents = page => page.evaluate(() => window.playthroughEvents);

export const searchReward = page => page.locator('.handover-flight[data-kind="search"]');

export async function finishSearchRewards(page, touch = false) {
  const reward = searchReward(page);
  let fromLeft = true;
  while (await reward.count()) {
    const item = await reward.getAttribute('data-item');
    const proceed = reward.locator('.handover-continue');
    if (touch) {
      // Consecutive taps at one point are a double tap, which must not spend two confirmations.
      await expect(proceed).toBeVisible();
      const { width, height } = await proceed.boundingBox();
      await proceed.tap({ position: { x: fromLeft ? 10 : width - 10, y: height / 2 } });
      fromLeft = !fromLeft;
    } else await proceed.click();
    await expect(reward.and(page.locator(`[data-item="${item}"]`))).toHaveCount(0);
  }
}

export async function clickItem(page, room, id, touch = false) {
  const { bbox } = [...rooms[room].items, rooms[room].echoItem].find(item => item?.id === id);
  const path = `/missions/${fixture.mission.id}/rooms/${room}/items/${id}/mask.png`;
  const position = await page.evaluate(async ({ path, bbox }) => {
    const image = new Image();
    image.src = path;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const [x0, y0, x1, y1] = bbox.map(value => Math.floor(value / 2));
    const width = x1 - x0 + 1;
    const { data } = context.getImageData(x0, y0, width, y1 - y0 + 1);
    const pixel = data.findIndex((value, index) => index % 4 === 0 && value === 255) / 4;
    if (pixel < 0) throw new Error(`No painted pixel in ${path}`);
    return [(x0 + pixel % width + 0.5) / canvas.width, (y0 + Math.floor(pixel / width) + 0.5) / canvas.height];
  }, { path, bbox });

  const box = await page.locator('.glimmer-scene').boundingBox();
  const x = box.x + box.width * position[0];
  const y = box.y + box.height * position[1];
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(page.locator(`.glimmer-patch[src$="/${id}/patch.webp"]`)).toHaveClass(/\bon\b/);
  await finishSearchRewards(page, touch);
}

export class BrokenPlaythroughStep extends Error {
  constructor(index, step, cause) {
    const target = step.item ?? step.interaction ?? step.room;
    super(`Step ${index + 1} (${step.action}${target ? ' ' + target : ''}): ${step.requires}`, { cause });
    this.name = 'BrokenPlaythroughStep';
    this.stepNumber = index + 1;
    this.action = step.action;
    this.prerequisite = step.requires;
  }
}

/** Drive a single fresh browser run. Return events only after the complete route succeeds. */
export async function runPlaythrough(page, route = playthroughRoute, lang = 'en') {
  const { ui, texts, dialogue, tuning } = fixture;
  const text = texts[lang];
  const labels = ui[lang];
  const button = name => page.getByRole('button', { name, exact: true });
  const scene = page.locator('.glimmer-scene');
  const dialog = page.locator('.case-dialog[open]');
  const itemButton = id => dialog.locator('.case-item').filter({ hasText: text.items[id] });
  const spotButton = room => scene.locator(room === transfer.room ? '.dark-area' : '.scene-inspect');
  const lineText = id => dialogue.lines[id].text[lang];
  const bubble = (id, timeout = 5_000) => expect(page.locator('.glimmer-subs').filter({ hasText: lineText(id) }))
    .toBeVisible({ timeout });
  const openCase = async () => {
    if (!await dialog.count()) await page.locator('.tool-case').click();
    await expect(dialog).toBeVisible();
  };

  const handlers = {
    async start() {
      await page.locator('#playtest-language').selectOption(lang);
      await button(labels.start).click();
      await page.getByRole('dialog').getByRole('button', { name: labels.start, exact: true }).click();
      await expect(page.locator('.vestibule')).toBeVisible();
      await page.locator('.switches button').first().click();
      await page.getByRole('checkbox').first().check();
      await page.keyboard.press('Escape');
    },
    async enter({ room }) {
      if (room === corridor) {
        await page.locator('.inner-hatch').click();
        return;
      }
      const door = button(text.rooms[room]);
      await expect(door).toBeVisible();
      await door.click();
      await expect(scene.locator('img').first()).toHaveAttribute('alt', text.rooms[room]);
      await expect(scene).toBeVisible();
    },
    async leave() {
      await page.locator('.leave-area, .scene-door').click();
      await expect(page.locator('.door')).toHaveCount(2);
    },
    async search({ room }) {
      if (room === vestibule) {
        await finishArrivalLines(page, 'intro');
        return;
      }
      await page.locator('.scene-search').click();
      await expect(page.locator('.finds')).toBeVisible();
    },
    async find({ room, item }) {
      if (room === vestibule) {
        const target = page.locator(`[data-tool="${item}"]`);
        await target.click();
        await expect(target).toHaveCount(0);
      } else await clickItem(page, room, item);
    },
    async 'arrival-line'({ phase }) { await finishArrivalLines(page, phase); },
    async 'talk-ship'() { await page.locator('.ship-talk').click(); },
    async 'choose-reply'({ number, choice }) {
      await page.locator('.choices button').nth(number - 1).click();
      const { response } = dialogue.questions.nodes.questions.choices.find(entry => entry.id === choice);
      const card = page.locator(`.scene-dialogue[data-line="${response.lineId}"] .speech-bubble`);
      await expect(card).toBeVisible();
      await card.click();
    },
    async inspect({ room }) {
      await spotButton(room).click();
      await bubble(rooms[room].interactions[0].lineWithout);
    },
    async hint() {
      await page.locator('.pip').click();
      await expect(page.locator('.objective')).toContainText(text.items[goal.needs]);
    },
    async take({ item }) {
      await openCase();
      await itemButton(item).click();
      await expect(itemButton(item)).toHaveAttribute('aria-pressed', 'true');
      await dialog.getByRole('button', { name: labels.toScene, exact: true }).click();
      await expect(dialog).toHaveCount(0);
    },
    async use({ room }) {
      if (room === vestibule) {
        await page.locator('.pip-companion').click();
        return;
      }
      await spotButton(room).click();
      await expect(scene.locator('.installed-part, .glimmer-light, .deck-light.lit').first()).toBeVisible();
    },
    async 'open-tuning'({ room }) {
      await spotButton(room).click();
      await bubble(dialogue.refs.room.tuningStart);
    },
    async tune({ parameter, index }) {
      await page.locator('.tuning-console input[type=range]').nth(index).fill(String(tuning.target[parameter] * 1000));
    },
    async 'close-tuning'() {
      await page.locator('.tuning-close.is-continue').click();
      await bubble(dialogue.refs.room.tuningDone);
    },
    async 'wait-for-memory'() {
      await bubble(dialogue.refs.room.memory);
      await bubble(dialogue.refs.entry.ascend, 20_000);
    },
    async lift() {
      await page.locator('.lift').click();
      await expect(page.locator('.passage')).toHaveClass(/\bupper\b/);
    },
    async combine({ items }) {
      await openCase();
      for (const item of items) await itemButton(item).click();
      await expect(dialog.locator('.case-success .sr-only')).toHaveText(lineText(dialogue.refs.case.assemblyResult));
      await expect(itemButton(recipe.output)).toBeVisible();
    },
    async 'open-circuit'({ room }) {
      await spotButton(room).click();
      await bubble(dialogue.refs.room.circuitStart);
    },
    async wire({ tile: { r, c } }) {
      await page.locator('.circuit-board button').nth(r * circuit.grid.cols + c).click();
    },
    async 'wait-for-reply'() {
      for (const key of ['sent', 'answer', 'last']) {
        await bubble(dialogue.refs.room[key], 20_000);
      }
    },
  };

  for (const [index, action] of route.entries()) {
    try {
      const before = (await readPlaythroughEvents(page)).length;
      await handlers[action.action](action);
      if (!['arrival-line', 'wait-for-memory', 'wait-for-reply'].includes(action.action)) {
        const events = (await readPlaythroughEvents(page)).slice(before);
        const accepted = events.some(event => event.type === 'cue' && event.action === action.action &&
          (action.room === undefined || event.room === action.room) &&
          (action.item === undefined || event.item === action.item) &&
          (action.interaction === undefined || event.interaction === action.interaction));
        if (!accepted) throw new Error('The game did not accept the requested action.');
      }
    } catch (error) {
      throw new BrokenPlaythroughStep(index, action, error);
    }
  }
  const events = await readPlaythroughEvents(page);
  if (events.at(-1)?.lineId !== dialogue.refs.room.last) {
    throw new BrokenPlaythroughStep(route.length, playthroughRoute.at(-1), new Error('The route ended before the final reply.'));
  }
  return events;
}
