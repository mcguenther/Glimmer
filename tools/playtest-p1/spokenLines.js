/**
 * The lines of Act I that get a recording. The player's own replies stay silent, a line with a changing name in it
 * cannot be recorded, and the speaker examples of the preview are not part of the act.
 */
export const spokenLines = (lines) => Object.values(lines).filter(({ speaker, parameters, triggers }) =>
  speaker !== 'visitor' && !parameters.length && !triggers.some(({ event }) => event === 'speaker-example'));

/** Approved lines which stay silent until the next recording session (issue #55). Remove them here once they are recorded. */
export const awaitsRecording = ({ id }) => id.startsWith('adventure.pip-talk.');
