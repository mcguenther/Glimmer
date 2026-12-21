import { readFileSync } from 'node:fs';
import { visit } from 'jsonc-parser';

export const pointer = (parts) => '/' + parts.map(part => String(part).replaceAll('~', '~0').replaceAll('/', '~1')).join('/');

/** Detect duplicate keys before JSON.parse can discard a line definition. */
export function readDialogueJson(file) {
  const source = readFileSync(file, 'utf8');
  const objects = [];
  const issues = [];
  visit(source, {
    onObjectBegin() { objects.push(new Map()); },
    onObjectEnd() { objects.pop(); },
    onObjectProperty(key, _offset, _length, line, column, path) {
      const siblings = objects.at(-1);
      const location = `${file}:${line + 1}:${column + 1}#${pointer([...path(), key])}`;
      if (siblings.has(key)) issues.push(`${location}: duplicate key ${key}; first at ${siblings.get(key)}`);
      else siblings.set(key, location);
    },
  });
  if (issues.length) throw new Error(issues.join('\n'));
  try { return JSON.parse(source); }
  catch (error) { throw new Error(`${file}: ${error.message}`); }
}
