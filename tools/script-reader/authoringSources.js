import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

export function sourceLocation(location) {
  const hash = location.indexOf('#');
  const file = location.slice(0, hash);
  const path = location.slice(hash + 2).split('/').map(part => part.replaceAll('~1', '/').replaceAll('~0', '~'));
  return { file, path };
}

const git = promisify(execFile);

export async function changedLanguages(lines, revision, cwd) {
  const files = new Map();
  for (const line of lines) {
    for (const location of Object.values(line.source)) {
      const { file } = sourceLocation(location);
      if (!files.has(file)) files.set(file, git('git', ['show', `${revision}:${file}`], { cwd })
        .then(({ stdout }) => JSON.parse(stdout), () => null));
    }
  }
  await Promise.all(files.values());

  const changed = new Map();
  for (const line of lines) {
    const languages = [];
    for (const [language, location] of Object.entries(line.source)) {
      const { file, path } = sourceLocation(location);
      const original = path.reduce((value, part) => value?.[part], await files.get(file));
      if (typeof original === 'string' && original !== line.text[language]) languages.push(language);
    }
    if (languages.length) changed.set(line.id, languages.sort());
  }
  return changed;
}
