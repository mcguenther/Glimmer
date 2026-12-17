import { generate, isSolved, rotateMask, rotateTile } from './minigames/conduits.js';

/** The socket consumes the prism. Only then may this visit change the circuit. */
export function circuitAction(save, config, action, value) {
  if (!config || save.location !== config.room || !save.used[config.room]?.includes(config.interaction)
    || save.circuit?.result) return save;
  const board = generate(config.grid);
  let tiles = save.circuit?.tiles ?? board.tiles;
  if (action === 'turn') {
    const { r, c } = value ?? {};
    if (!Number.isInteger(r) || !Number.isInteger(c) || !tiles[r]?.[c]) return save;
    tiles = rotateTile({ ...board, tiles }, r, c).tiles;
  } else if (action === 'assist') tiles = board.solution;
  else if (action === 'restore' && !save.circuit) {
    // All cells must still be rotations of the original piece.
    if (!Array.isArray(value) || value.length !== board.rows || !board.tiles.every((row, r) =>
      Array.isArray(value[r]) && value[r].length === board.cols &&
      row.every((mask, c) => [0, 1, 2, 3].some(n => rotateMask(mask, n) === value[r][c])))) return save;
    tiles = value;
  } else return save;
  const result = action === 'assist' ? 'assisted' : isSolved({ ...board, tiles }) ? 'solved' : null;
  return { ...save, circuit: { tiles, result } };
}
