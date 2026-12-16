import { PARAMS, isTuned } from './minigames/tuning.js';

function validValues(values) {
  return values && Object.keys(values).length === PARAMS.length &&
    PARAMS.every((key) => Number.isFinite(values[key]) && values[key] >= 0 && values[key] <= 1);
}

export function validTuning(config) {
  return config?.type === 'tuning' && Boolean(config.id) && validValues(config.start) && validValues(config.target)
    && config.tolerance >= .02 && config.tolerance <= .2 && Number.isFinite(config.tolerance)
    && !isTuned(config.start, config.target, config.tolerance);
}

/** Installation and puzzle creation are committed in the same visit snapshot. */
export function installTuning(save, goal, config) {
  if (save.location !== goal.room || !save.used[goal.room]?.includes(goal.interaction) || save.puzzle) return save;
  return { ...save, puzzle: { id: config.id, values: { ...config.start }, result: null } };
}

export function tune(save, goal, config, action, values) {
  const puzzle = save.puzzle;
  if (!puzzle || puzzle.id !== config.id || puzzle.result || save.location !== goal.room ||
      !save.used[goal.room]?.includes(goal.interaction)) return save;
  let result = null;
  if (action === 'reset') values = config.start;
  else if (action === 'assist') result = 'assisted';
  else if (action === 'change' && validValues(values)) {
    if (isTuned(values, config.target, config.tolerance)) result = 'solved';
  } else return save;
  return { ...save, puzzle: { id: config.id, values: { ...(result ? config.target : values) }, result } };
}
