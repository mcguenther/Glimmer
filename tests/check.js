// node tests/check.js            unit tests, build and the browser tests affected since origin/main
// node tests/check.js game       unit tests of the published game (release)
// node tests/check.js game-e2e   browser tests of the published game (release, after a build)
// --list                         print the affected browser tests without running anything
import { execFileSync, execSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { TOOL_TESTS, affectedSpecs, specs } from './groups.js';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);

/** Committed, uncommitted and untracked changes of this branch, or null if origin/main is unknown. */
function changedFiles() {
  try {
    const base = execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8' }).trim();
    return [...git('diff', '--name-only', '--no-renames', '-z', base), ...git('ls-files', '--others', '--exclude-standard', '-z')];
  } catch {
    return null;
  }
}

function run(command, env) {
  try {
    execSync(command, { stdio: 'inherit', env: { ...process.env, ...env } });
  } catch (error) {
    process.exit(error.status || 1);
  }
}

const browserTests = names => run('npx playwright test', { GLIMMER_E2E: names.join(',') });
const [mode = 'affected'] = process.argv.slice(2).filter(arg => !arg.startsWith('--'));

if (mode === 'game') {
  const files = ['tests/engine', 'tests/content'].flatMap(dir => readdirSync(dir, { recursive: true })
    .map(name => `${dir}/${name.replaceAll('\\', '/')}`))
    .filter(path => path.endsWith('.test.js') && !TOOL_TESTS.includes(path));
  run(`npx vitest run ${files.join(' ')}`);
} else if (mode === 'game-e2e') {
  browserTests(specs().filter(spec => spec.group === 'game').map(spec => spec.name));
} else if (mode === 'affected') {
  const changed = changedFiles();
  const names = changed ? affectedSpecs(changed) : specs().map(spec => spec.name);
  if (!changed) console.log('origin/main is unknown, so every browser test runs.');
  console.log(names.length ? `Browser tests (${names.length} of ${specs().length} files): ${names.join(', ')}` : 'These changes need no browser tests.');
  if (!process.argv.includes('--list')) {
    run('npm test');
    run('npm run build');
    if (names.length) browserTests(names);
  }
} else {
  console.error(`Unknown mode: ${mode}`);
  process.exit(1);
}
