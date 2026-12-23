import { copyFileSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';

export function copyReaderCheckout(cwd, missionId) {
  for (const dir of ['public/missions', 'src', 'tools', 'docs']) mkdirSync(join(cwd, dir), { recursive: true });
  copyFileSync('package.json', join(cwd, 'package.json'));
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'junction');
  for (const dir of ['src/engine', 'src/game', 'src/i18n', 'docs/stillgrund-script', 'tools/playtest-p1', 'tools/script-reader', `public/missions/${missionId}`]) {
    cpSync(dir, join(cwd, dir), { recursive: true, filter: path => !path.endsWith('/dist') });
  }
}
