/**
 * Letters as a finger writes them, each as the strokes of one hand movement: 100 tall, `[width, path]`. Only the letters
 * that the texts need; `checkGame` names the ones that are missing.
 */
export const LETTERS = {
  A: [68, 'M4 98L34 6L64 97M15 66L53 63'],
  B: [66, 'M13 97L12 8C62 -2 60 45 15 49C78 45 70 103 13 97'],
  D: [70, 'M12 8L11 96C82 98 78 0 12 8'],
  E: [62, 'M57 7L12 11L10 94L59 91M11 51L47 48'],
  G: [70, 'M62 24C50 3 8 6 6 52C5 98 52 102 63 78L64 55L40 57'],
  I: [22, 'M12 8L10 97'],
  N: [70, 'M8 98L11 8L58 95L62 5'],
  O: [74, 'M38 6C-5 8 -5 96 35 97C78 97 76 3 38 6'],
  T: [68, 'M3 13L66 8M35 11L33 98'],
  U: [70, 'M8 8C5 52 4 97 35 96C65 95 62 50 63 7'],
  V: [68, 'M4 8L34 97L65 6'],
};

const GAP = 15;
const LEADING = 128;

/**
 * Every stroke of a text in the order in which it is written: `{ path, transform }`, with the size of the whole. There is
 * hardly any room left for the very last letter, so it comes out narrow and slips down a little.
 */
export function strokesOf(text) {
  const lines = text.split('\n');
  const strokes = [];
  let width = 0;
  lines.forEach((line, row) => {
    let x = row * 5;
    [...line].forEach((letter, i) => {
      const [wide, paths] = LETTERS[letter] ?? [40, ''];
      const last = row === lines.length - 1 && i === line.length - 1;
      const [sx, sy, turn] = last ? [.52, .84, 9] : [1, 1 - ((i * 7) % 3) * .03, ((i * 5) % 7) - 3];
      const y = row * LEADING + (last ? 20 : ((i * 11) % 9) - 4);
      for (const path of paths.split('M').filter(Boolean)) strokes.push({ path: `M${path}`, transform: `translate(${x} ${y}) rotate(${turn}) scale(${sx} ${sy})` });
      x += wide * sx + GAP;
    });
    width = Math.max(width, x - GAP);
  });
  return { strokes, width, height: (lines.length - 1) * LEADING + 100 };
}

/** The letters of a text that nobody can write. */
export const unwritable = (text) => [...new Set(text.replace(/\s/g, ''))].filter((letter) => !LETTERS[letter]);
