/**
 * Paints single frames of a walk with Codex; every frame is one picture of the owner's allowance.
 * `node pointnclick/lab/tools/paint-walk.mjs <guides folder> <side view.png> <output folder> <frames in all> <frame> [frame ...]`
 * The guides come from `guides.mjs` with the same number of frames. Frames count from 1. Up to four run at once.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const [guides, side, out, total, ...frames] = process.argv.slice(2);
if (!frames.length) throw new Error('Name the frames to paint.');
const run = promisify(execFile);
const root = join(import.meta.dirname, '../../..');
const template = readFileSync(join(import.meta.dirname, '../prompts/walk-frame.txt'), 'utf8');

/** What the legs do in the first half of the double step, for eight moments. `A` carries the weight, `B` swings through. */
const LEGS = [
  'The A leg is stretched far forward and has just touched the floor with the heel, toes up. The B leg is stretched far behind, only the tip of the shoe still on the floor, heel up. The longest step of the cycle.',
  'The A leg is in front of the body, its shoe now flat on the floor, the knee a little bent. The B leg is far behind, the heel high, the tip of the shoe just leaving the floor.',
  'The A shoe stands flat, a little in front of the body, and carries the weight. The B leg is behind, the shoe just above the floor and tipped, heel higher than toe, the knee bent.',
  'The A shoe stands flat almost below the body. The B shoe is in the air behind it, the B knee bent and moving forward.',
  'The A leg stands straight and upright below the body, the body is at its highest. The B shoe is in the air close behind the standing leg, the B knee bent in front of it.',
  'The A leg stands on the flat shoe, leaning slightly back. The B knee is raised in front of the body, the B shoe passes the standing leg above the floor.',
  'The A leg leans back, its shoe still flat on the floor a little behind the body. The B leg swings forward, the B shoe low above the floor in front of the body.',
  'The A leg is well behind the body, its heel begins to lift. The B leg reaches far forward, almost straight, the heel just above the floor, toes up.',
];
const ARMS = ['swings far back', 'swings back', 'is a little behind the body', 'hangs down, slightly back', 'hangs straight down', 'hangs down, slightly forward', 'swings forward', 'swings far forward'];

export function describePose(frame, count) {
  const phase = ((frame - 1) / count) % 1;
  const second = phase >= .5;
  const moment = Math.round((phase % .5) * 16) % 8;
  const [a, b] = second ? ['FAR (blue)', 'NEAR (orange)'] : ['NEAR (orange)', 'FAR (blue)'];
  const legs = LEGS[moment].replace(/\bA\b/g, a).replace(/\bB\b/g, b);
  return `- Legs: ${legs}\n- Arms: the ${a} arm ${ARMS[moment]}, the ${b} arm does the opposite. Both hands are empty and relaxed.`;
}

mkdirSync(out, { recursive: true });
const queue = [...frames];
const worker = async () => {
  for (let frame = queue.shift(); frame; frame = queue.shift()) {
    const picture = resolve(out, `frame-${frame}.png`);
    if (existsSync(picture)) { console.log(`${picture} exists already`); continue; }
    const prompt = resolve(out, `frame-${frame}.txt`);
    writeFileSync(prompt, template.replace('{pose}', describePose(Number(frame), Number(total))));
    const { stdout } = await run('bash', [join(root, 'tools/images/codex_image.sh'), picture, prompt, resolve(guides, `pose-${frame}.png`), resolve(side)])
      .catch((error) => ({ stdout: `frame ${frame} failed: ${error.stdout ?? ''}${error.stderr ?? ''}` }));
    console.log(stdout.trim().split('\n').slice(-2).join('\n'));
  }
};
await Promise.all(Array.from({ length: 4 }, worker));
