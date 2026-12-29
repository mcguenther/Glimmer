/** The values at `position` between rising `stops`, each `[position, value, …]`; beyond the ends the last ones hold. */
export function between(stops, position) {
  const next = stops.findIndex(([at]) => at >= position);
  if (next === 0) return stops[0].slice(1);
  if (next < 0) return stops.at(-1).slice(1);
  const [from, to] = [stops[next - 1], stops[next]];
  const share = (position - from[0]) / (to[0] - from[0]);
  return from.slice(1).map((value, i) => value + (to[i + 1] - value) * share);
}
