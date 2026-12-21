import { readFileSync } from 'node:fs';
import { findNodeAtLocation, parseTree } from 'jsonc-parser';
import { loadFixture } from '../playtest-p1/loadFixture.js';
import { sourceLocation } from './authoringSources.js';

// Python uses the same catalogue as the reader and preview. Edit only the JSON string tokens.
const { fixture } = loadFixture();
const files = new Map();
const targets = [];
for (const line of Object.values(fixture.dialogue.lines)) {
  for (const [language, location] of Object.entries(line.source)) {
    const { file, path } = sourceLocation(location);
    if (!files.has(file)) {
      const source = readFileSync(file, 'utf8');
      files.set(file, { source, tree: parseTree(source) });
    }
    const { source, tree } = files.get(file);
    // JSON Pointer uses strings. jsonc-parser uses numbers for array indices.
    const parts = [];
    let node = tree;
    for (const part of path) {
      parts.push(node?.type === 'array' ? Number(part) : part);
      node = findNodeAtLocation(tree, parts);
    }
    if (node?.type !== 'string' || node.value !== line.text[language]) {
      throw new Error(`${location}: cannot locate the catalogue text for ${line.id} (${language})`);
    }
    const start = Buffer.byteLength(source.slice(0, node.offset));
    const end = start + Buffer.byteLength(source.slice(node.offset, node.offset + node.length));
    targets.push({ id: line.id, language, file, start, end, parameters: line.parameters });
  }
}

process.stdout.write(JSON.stringify({
  sources: Object.fromEntries([...files].map(([file, { source }]) => [file, source])), targets,
}));
