import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const read = (path) => readFile(resolve(root, path), 'utf8');
const write = (path, content) => writeFile(resolve(here, path), content, 'utf8');

const [corpusSource, engineSource, liveSource, widgetSource] = await Promise.all([
  read('api/_times-rag-corpus.js'),
  read('api/_rag-engine.js'),
  read('api/_live-rag.js'),
  read('assets/adaptive-assistant.js'),
]);

const replaceRequired = (source, pattern, replacement, label) => {
  if (!source.includes(pattern)) throw new Error('Expected source pattern not found: ' + label);
  return source.replace(pattern, replacement);
};

const corpus = replaceRequired(
  corpusSource,
  'module.exports =',
  'export const __moduleExports =',
  'corpus CommonJS export',
).replace(/export const __moduleExports = \{([^}]+)\};?/, 'export {$1};');

let engine = replaceRequired(
  engineSource,
  "const { CHUNKS, CORPUS_META } = require('./_times-rag-corpus.js');",
  "import { CHUNKS, CORPUS_META } from './corpus.mjs';",
  'engine corpus import',
);
engine = engine.replace(/module\.exports\s*=\s*\{([^}]+)\};?/, 'export {$1};');

const live = liveSource.replace(/module\.exports\s*=\s*\{([^}]+)\};?/, 'export {$1};');
if (live === liveSource) throw new Error('Live RAG CommonJS export was not converted.');

await Promise.all([
  write('corpus.mjs', corpus),
  write('engine.mjs', engine),
  write('live.mjs', live),
  write('assistant-widget.mjs', 'const source = ' + JSON.stringify(widgetSource) + ';\nexport default source;\n'),
]);

console.log('Generated corpus.mjs, engine.mjs, live.mjs and assistant-widget.mjs from canonical sources.');
