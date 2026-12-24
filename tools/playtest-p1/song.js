/**
 * The ship's song and the reply from Stillgrund, as notes for `audio.tones` (src/game/audioPlayer.js).
 * `at` and `length` are seconds.
 */
/** Clean, with its small wobble. */
export const song = [[392, 0, .7], [494, .6, .6], [587, 1.1, .9], [523, 1.9, .5], [494, 2.35, .5], [440, 2.8, .8], [494, 3.5, 1.7]]
  .map(([freq, at, length]) => ({ freq, at, length, wobble: 5 }));

/** One chord. The voices start one after the other, and the middle one is slightly flat. */
export const reply = [{ freq: 294, at: 0 }, { freq: 362, at: .16 }, { freq: 440, at: .27 }]
  .map(note => ({ ...note, length: 2.9, gain: .13, wobble: 7 }));

const end = 7;
/** Both together: the voices of the reply join the song one by one and hold its last note. */
export const duet = [
  ...song.map((note, i) => (i < song.length - 1 ? note : { ...note, length: end - note.at })),
  ...[1.1, 2.35, 3.5].map((at, i) => ({ ...reply[i], at, length: end - at, gain: .11 })),
];
export const duetMs = end * 1000;
