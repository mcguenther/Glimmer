/** `figure.json` with the addresses of its painted pieces instead of their file names. */
export const withPictures = (figure, url) => ({
  ...figure, joints: Object.fromEntries(Object.entries(figure.joints ?? {}).map(([name, joint]) => [name, { ...joint, file: url(joint.file) }])),
});

/**
 * Sorts figures by what they do in the game: the `hero` is the one the player moves, `people` stand in for the fixed
 * pictures their views replace, by the name of that picture.
 */
export function castOf(figures, heroId) {
  const views = figures.flatMap((figure) => Object.entries(figure.views ?? {}).map(([view, { replaces, frame }]) => ({ figure, view, replaces, frame })));
  return {
    hero: figures.find(({ id, player }) => (heroId ? id === heroId : player)) ?? null,
    people: Object.fromEntries(views.filter(({ replaces }) => replaces).flatMap((one) => [one.replaces].flat().map((name) => [name, one]))),
  };
}
