// Static ES import graph guard for desktop/src. A cycle makes module ownership
// ambiguous and breaks the injected-callback boundary (main.js must never be
// imported back by an extracted module), so fail with a non-zero exit code.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const COMMENT_OR_STRING = /(['"`])(?:\\.|(?!\1)[^\\])*\1?|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;

function stripComments(source) {
  // Keep string literals (they hold module specifiers); drop only comments.
  let masked = '';
  let last = 0;
  for (const match of source.matchAll(COMMENT_OR_STRING)) {
    const token = match[0];
    if (token.startsWith('//') || token.startsWith('/*')) {
      masked += source.slice(last, match.index) + token.replace(/[^\n]/g, ' ');
      last = match.index + token.length;
    }
  }
  return masked + source.slice(last);
}

const STATIC_IMPORT = /(?:^|[\n;])\s*import\s+(?:[^;'"`]*?\s+from\s+)?(['"])([^'"]+)\1/g;
const STATIC_EXPORT = /(?:^|[\n;])\s*export\s+(?:[^;'"`]*?\s+from\s+)(['"])([^'"]+)\1/g;

function moduleSpecifiers(source) {
  const code = stripComments(source);
  const specifiers = [];
  for (const pattern of [STATIC_IMPORT, STATIC_EXPORT]) {
    pattern.lastIndex = 0;
    for (const match of code.matchAll(pattern)) specifiers.push(match[2]);
  }
  return specifiers;
}

function listModules(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listModules(full));
    else if (/\.(?:m?js)$/.test(entry.name)) files.push(full);
  }
  return files.sort();
}

function resolveImport(fromFile, specifier, knownFiles) {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return null;
  if (!/\.(?:m?js)$/.test(specifier)) return null;
  const resolved = path.resolve(path.dirname(fromFile), specifier);
  if (!knownFiles.has(resolved)) return null;
  return resolved;
}

export function analyzeImportGraph(sourceDir) {
  const root = path.resolve(sourceDir);
  const files = listModules(root);
  const known = new Set(files);
  const graph = new Map();
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    const edges = [];
    for (const specifier of moduleSpecifiers(source)) {
      const target = resolveImport(file, specifier, known);
      if (target) edges.push(target);
    }
    graph.set(file, [...new Set(edges)]);
  }
  const state = new Map(); // 1 = visiting, 2 = done
  const stack = [];
  const cycles = [];
  function visit(file) {
    state.set(file, 1);
    stack.push(file);
    for (const next of graph.get(file) || []) {
      const mark = state.get(next) || 0;
      if (mark === 0) visit(next);
      else if (mark === 1) {
        const start = stack.indexOf(next);
        cycles.push([...stack.slice(start), next].map((item) => path.relative(root, item)));
      }
    }
    stack.pop();
    state.set(file, 2);
  }
  for (const file of files) if (!state.has(file)) visit(file);
  return { root, files, graph, cycles };
}

// Frozen pre-existing core.js session-command cycles. PR C extraction removes
// this legacy debt; any other cycle (including a new core cycle) must fail CI.
const FROZEN_LEGACY_CYCLES = new Set([
  'core.js -> svg-asset.js',
  'core.js -> svg-asset.js -> svg-import.js',
  'core.js -> svg-asset.js -> svg-composition.js',
  'core.js -> svg-asset.js -> svg-part.js',
  'artwork-creation.js -> core.js',
  'artwork-candidate.js -> artwork-creation.js -> core.js',
  'artwork-creation.js -> artwork-duplication.js -> core.js',
  'artwork-creation.js -> artwork-duplication.js -> artwork-move-target.js -> core.js',
  'artwork-deletion.js -> core.js',
  'core.js -> effect-insert-plan.js',
  'artwork-alignment.js -> core.js',
  'core.js -> node-output-alignment.js',
  'artwork-alignment.js -> core.js -> node-output-alignment.js',
  'core.js -> point-alignment.js',
  'artwork-alignment.js -> core.js -> point-alignment.js',
  'core.js -> direct-selection.js -> point-alignment.js',
  'artwork-distribution.js -> core.js',
  'artwork-alignment.js -> artwork-distribution.js -> core.js',
  'artwork-gap-distribution.js -> core.js',
  'artwork-alignment.js -> artwork-gap-distribution.js -> core.js',
  'core.js -> project-composition-import.js',
]);
const cycleKey = (cycle) =>
  [...new Set(cycle)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join(' -> ');

export function checkImportCycles(sourceDir) {
  const { files, cycles } = analyzeImportGraph(sourceDir);
  const legacy = cycles.filter((cycle) => FROZEN_LEGACY_CYCLES.has(cycleKey(cycle)));
  const unexpected = cycles.filter((cycle) => !FROZEN_LEGACY_CYCLES.has(cycleKey(cycle)));
  return { moduleCount: files.length, cycles, legacyCycles: legacy, newCycles: unexpected };
}

function main() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const sourceDir = process.argv[2] || path.resolve(scriptDir, '../src');
  const { moduleCount, cycles, legacyCycles, newCycles } = checkImportCycles(sourceDir);
  if (newCycles.length) {
    console.error(`New import cycles found (${newCycles.length}):`);
    for (const cycle of newCycles) console.error(`  ${cycle.join(' -> ')}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `Import graph clean: ${moduleCount} modules, 0 new cycles (${legacyCycles.length}/${cycles.length} frozen legacy core cycles).`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
