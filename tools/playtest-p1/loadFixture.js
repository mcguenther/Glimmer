import { readFileSync, statSync } from 'node:fs';
import { validTuning } from '../../src/engine/visitTuning.js';
import { join } from 'node:path';

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function select(entries, ids, path) {
  if (new Set(ids).size !== ids.length) throw new Error(`${path}: duplicate selection`);
  return ids.map((id) => {
    const entry = entries.find((candidate) => candidate.id === id);
    if (!entry) throw new Error(`${path}: missing ${id}`);
    return entry;
  });
}

/** Check fixture selections against the shipped pack and collect only their media. */
/** `textLines` are extra existing lines referenced by preview dialogues, with their recorded voices. */
export function loadFixture(publicDir, definition, textLines = []) {
  const base = `missions/${definition.mission}`;
  const source = (path) => join(publicDir, base, path);
  const assets = new Map();
  function include(path) {
    const url = `${base}/${path}`;
    const file = source(path);
    if (!statSync(file).isFile()) throw new Error(`${file}: expected a file`);
    assets.set(url, file);
  }

  const manifestPath = source('mission.json');
  const { id, theme, helper, cast, voices } = readJson(manifestPath);
  const { tuning, echo, entryLines } = definition;
  if (!definition.rooms[echo?.room] || !echo.item || !echo.memory) throw new Error('fixture.json: invalid echo');
  if (!validTuning(tuning)) throw new Error('fixture.json: invalid tuning configuration');
  const rooms = {};
  const items = new Map();
  const interactions = [];
  if (helper) include(helper.image);

  for (const [roomId, selection] of Object.entries(definition.rooms)) {
    const roomFolder = `rooms/${roomId}`;
    const path = source(`${roomFolder}/room.json`);
    const room = readJson(path);
    if (roomId === definition.goal.room && room.minigame?.type !== tuning.type) throw new Error(`${path}: expected tuning`);
    const selected = select(room.items, selection.items, path);
    const keep = select(selected, selection.keep ?? [], path);
    const activeItems = selected.map((item) => keep.includes(item) ? { ...item, inventory: true } : item);
    const exitBox = selection.exit ? select(room.interactions, [selection.exit], path)[0].bbox : null;
    const activeSpots = select(room.interactions ?? [], selection.interactions, path);
    rooms[roomId] = { id: room.id, scene: room.scene, exitBox, rewardOnComplete: Boolean(selection.rewardOnComplete), items: activeItems, interactions: activeSpots, searchFirst: Boolean(selection.searchFirst) };
    if (room.id !== roomId) throw new Error(`${path}: expected room ${roomId}`);

    include(`${roomFolder}/scene.webp`);
    include(`${roomFolder}/scene-1376.webp`);
    const mediaItems = [...activeItems];
    if (roomId === echo.room) {
      const [echoItem] = select(room.items, [echo.item], path);
      if (echoItem.inventory) throw new Error(`${path}: the memory target cannot grant inventory`);
      rooms[roomId].echoItem = echoItem;
      mediaItems.push(echoItem);
    }
    for (const item of mediaItems) {
      if (items.has(item.id)) throw new Error(`${path}: duplicate item ${item.id}`);
      items.set(item.id, item);
      const lock = room.interactions?.find((spot) => spot.unlocks === item.id);
      if (lock && !activeSpots.includes(lock)) throw new Error(`${path}: ${item.id} requires inactive ${lock.id}`);
      for (const media of ['mask.png', 'patch.webp', 'sprite.webp', 'icon.webp']) {
        include(`${roomFolder}/items/${item.id}/${media}`);
      }
    }
    for (const spot of activeSpots) {
      if (spot.unlocks && !activeItems.some((item) => item.id === spot.unlocks)) {
        throw new Error(`${path}: ${spot.id} unlocks inactive ${spot.unlocks}`);
      }
      interactions.push({ spot, path });
    }
  }

  const consumed = new Set();
  for (const { spot, path } of interactions) {
    if (!items.get(spot.needs)?.inventory) throw new Error(`${path}: ${spot.id} requires missing inventory item ${spot.needs}`);
    if (consumed.has(spot.needs)) throw new Error(`${path}: multiple interactions consume ${spot.needs}`);
    consumed.add(spot.needs);
  }

  const { source: garden, room: deck, interaction } = definition.transfer;
  const lock = rooms[deck]?.interactions.find(spot => spot.id === interaction);
  if (!lock?.unlocks || !rooms[garden]?.items.some(item => item.id === lock.needs)) {
    throw new Error('fixture.json: invalid transfer');
  }
  const transfer = { ...definition.transfer, needs: lock.needs, target: lock.unlocks };
  for (const id of [garden, deck]) rooms[id].requires = { room: echo.room, item: echo.item };

  const { recipe } = definition;
  if (!recipe.output || items.has(recipe.output) || recipe.inputs.length !== 2 ||
      new Set(recipe.inputs).size !== 2 || !recipe.inputs.includes(transfer.target) ||
      !recipe.inputs.every(id => items.get(id)?.inventory && !consumed.has(id))) {
    throw new Error('fixture.json: invalid lens recipe');
  }
  const circuit = { ...definition.circuit, needs: recipe.output };
  const workshop = rooms[circuit.room];
  if (!workshop?.searchFirst
    || !Number.isInteger(circuit.grid.seed)) throw new Error('fixture.json: invalid circuit');
  workshop.requires = { room: deck, item: transfer.target };
  workshop.interactions.push({ id: circuit.interaction, bbox: circuit.bbox, needs: circuit.needs, circuit: true });

  const pair = definition.pair;
  if (new Set(pair).size !== 2 || pair.length !== 2 || !pair.every((id) => items.get(id)?.inventory)) {
    throw new Error('fixture.json: expected two distinct retained items for inspection');
  }
  const goal = definition.goal;
  const goalSpot = rooms[goal.room]?.interactions.find((spot) => spot.id === goal.interaction);
  if (!goalSpot) throw new Error(`${source(`rooms/${goal.room}/room.json`)}: missing active goal ${goal.interaction}`);

  for (const track of definition.music) include(`audio/music/${track}.mp3`);
  const texts = {};
  for (const lang of ['en', 'de']) {
    const path = source(`text/${lang}.json`);
    const text = readJson(path);
    const lines = {};
    const lineIds = new Set([circuit.lineStart, circuit.answer, tuning.lineStart, tuning.lineDone, echo.memory, ...Object.values(entryLines)]);
    for (const { spot } of interactions) {
      lineIds.add(spot.lineWithout);
      lineIds.add(spot.lineDone);
    }
    for (const lineId of lineIds) {
      if (!text.lines[lineId]) throw new Error(`${path}: missing line ${lineId}`);
      lines[lineId] = text.lines[lineId];
      if (voices?.includes(lang)) {
        include(`audio/voice/${lang}/${lineId}.mp3`);
        include(`audio/voice/${lang}/${lineId}.words.json`);
      }
    }
    for (const lineId of textLines) {
      if (!text.lines[lineId]) throw new Error(`${path}: missing line ${lineId}`);
      if (lines[lineId]) continue;
      lines[lineId] = text.lines[lineId];
      if (voices?.includes(lang)) {
        include(`audio/voice/${lang}/${lineId}.mp3`);
        include(`audio/voice/${lang}/${lineId}.words.json`);
      }
    }
    for (const roomId of Object.keys(rooms)) {
      if (!text.rooms[roomId]) throw new Error(`${path}: missing room name ${roomId}`);
    }
    for (const itemId of items.keys()) {
      if (items.get(itemId).inventory && !definition.ui[lang].descriptions[itemId]) {
        throw new Error(`fixture.json: missing ${lang} description for ${itemId}`);
      }
      if (!text.items[itemId]) throw new Error(`${path}: missing item name ${itemId}`);
    }
    if (!definition.ui[lang].descriptions[recipe.output]) throw new Error('fixture.json: missing lens description');
    texts[lang] = {
      items: { ...Object.fromEntries([...items.keys()].map(itemId => [itemId, text.items[itemId]])), [recipe.output]: definition.ui[lang].circuitTitle },
      rooms: Object.fromEntries(Object.keys(rooms).map((roomId) => [roomId, text.rooms[roomId]])),
      helper: text.helper,
      lines,
    };
  }

  return {
    assets,
    fixture: {
      mission: { id, theme, helper, cast, voices, music: { tracks: definition.music } },
      rooms, pair, recipe, tuning, echo, transfer, circuit, entryLines, goal: { ...goal, needs: goalSpot.needs }, texts, ui: definition.ui,
    },
  };
}
