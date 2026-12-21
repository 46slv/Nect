import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  NUMERIC_FINITE_ERROR,
  canonicalNumericDisplay,
  createNumericControlRegistry,
  formatNumericValue,
  parseNumericText,
  restoreNumericInput,
  settleNumericControlDisplay,
} from '../src/numeric-control-registry.js';

class FakeEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.bubbles = !!init.bubbles;
  }
}

function fakeInput(overrides = {}) {
  const dispatched = [];
  return Object.assign(
    {
      id: '',
      type: 'number',
      inputMode: '',
      value: '',
      defaultValue: '',
      disabled: false,
      readOnly: false,
      dataset: {},
      ownerDocument: { defaultView: { Event: FakeEvent } },
      matches: () => false,
      closest: () => null,
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent(event) {
        dispatched.push(event);
        return true;
      },
      dispatched,
    },
    overrides,
  );
}

function minimalRegistry() {
  const escaped = [];
  const registry = createNumericControlRegistry({
    pngPpi: () => 300,
    pngSettingsRevision: () => 0,
    pngExportMode: () => 'scale',
    pngDimensions: () => ({}),
    notify() {},
    onNumericEscape: (input) => escaped.push(input),
  });
  return { registry, escaped };
}

test('numeric parsing and formatting reject blank and non-finite drafts while keeping zero valid', () => {
  assert.equal(NUMERIC_FINITE_ERROR, 'Expected a finite number');
  assert.deepEqual(parseNumericText(''), { error: NUMERIC_FINITE_ERROR });
  assert.deepEqual(parseNumericText('   '), { error: NUMERIC_FINITE_ERROR });
  assert.deepEqual(parseNumericText(undefined), { error: NUMERIC_FINITE_ERROR });
  assert.deepEqual(parseNumericText('NaN'), { error: NUMERIC_FINITE_ERROR });
  assert.deepEqual(parseNumericText('Infinity'), { error: NUMERIC_FINITE_ERROR });
  assert.deepEqual(parseNumericText('12x'), { error: NUMERIC_FINITE_ERROR });
  assert.deepEqual(parseNumericText('0'), { value: 0 });
  assert.deepEqual(parseNumericText('-3.5'), { value: -3.5 });
  assert.deepEqual(parseNumericText('1e3'), { value: 1000 });
  assert.deepEqual(parseNumericText('', { allowBlank: true }), { value: null, blank: true });
  assert.deepEqual(parseNumericText('4', { message: 'Enter an axis value' }), { value: 4 });
  assert.deepEqual(parseNumericText('', { message: 'Enter an axis value' }), {
    error: 'Enter an axis value',
  });
  assert.equal(formatNumericValue(1.23456), '1.23456');
  assert.equal(formatNumericValue(NaN), '');
  assert.equal(formatNumericValue(12.3456, { dataset: { value: '' } }), '12.346');
});

test('canonical display and settlement share one normalization without defaultValue pollution', () => {
  assert.equal(canonicalNumericDisplay({ type: 'Value' }, 'value', 1.23456, 1), '1.235');
  assert.equal(canonicalNumericDisplay({ type: 'Value' }, 'value', null), '');
  assert.equal(canonicalNumericDisplay({ type: 'Rectangle' }, 'cornerRadius', 1.23456), '1.23456');
  assert.equal(
    canonicalNumericDisplay({ type: 'Geometry Repeater' }, 'rotation', 45.6789),
    '45.6789',
  );
  assert.equal(canonicalNumericDisplay({ type: 'Value' }, 'value', 1.23456, 100), '123.456');

  const restored = fakeInput({ value: '', defaultValue: '17' });
  restoreNumericInput(restored);
  assert.equal(restored.value, '17');
  restoreNumericInput(restored, 23.5);
  assert.equal(restored.value, '23.5');

  const draft = fakeInput({
    value: '.5',
    defaultValue: '1',
    type: 'text',
    dataset: { numericExpression: 'true' },
  });
  restoreNumericInput(draft);
  assert.equal(draft.value, '1');
  assert.equal(draft.type, 'number');
  assert.equal(draft.inputMode, '');
  assert.equal(draft.dataset.numericExpression, undefined);

  const settled = fakeInput({ value: '1.23456', defaultValue: '1', matches: () => true });
  settleNumericControlDisplay(settled, true, () => ({
    node: { type: 'Value' },
    key: 'value',
    value: 1.23456,
    factor: 1,
    base: false,
  }));
  assert.equal(settled.value, '1.235');
  assert.equal(settled.defaultValue, '1.235');
  settleNumericControlDisplay(settled, null);
  assert.equal(settled.value, '1.235');
  assert.equal(settled.defaultValue, '1.235');

  const rejected = fakeInput({ value: '', defaultValue: '42', matches: () => true });
  settleNumericControlDisplay(rejected, true, () => null);
  assert.equal(rejected.value, '42', 'a blank control falls back to its authored defaultValue');
});

test('descriptor registry exposes one numeric contract and resolves each surface once', () => {
  const { registry, escaped } = minimalRegistry();
  const names = registry.descriptors.map((descriptor) => descriptor.name);
  for (const name of [
    'alignmentSpacing',
    'remapOutput',
    'remapIndividual',
    'remapBatch',
    'handlePolar',
    'pngPpi',
    'textPathStart',
    'manualLeading',
    'textWrap',
    'pairKerning',
    'textSelection',
    'layoutGrid',
    'numericCommand',
    'pointSpacing',
    'pointOrScalar',
    'arrangementGap',
    'parameter',
    'variableAxis',
  ])
    assert.ok(names.includes(name), `missing descriptor ${name}`);

  for (const descriptor of registry.descriptors) {
    for (const method of [
      'parse',
      'format',
      'read',
      'begin',
      'preview',
      'commit',
      'cancel',
      'valid',
      'enterCommit',
      'escapeRestore',
    ])
      assert.equal(typeof descriptor[method], 'function', `${descriptor.name}.${method}`);
  }

  assert.equal(
    registry.resolve(fakeInput({ dataset: { alignSpacing: '' } })).name,
    'alignmentSpacing',
  );
  assert.equal(registry.resolve(fakeInput({ id: 'png-ppi', dataset: {} })).name, 'pngPpi');
  assert.equal(
    registry.resolve(fakeInput({ dataset: { variableAxis: 'wght' } })).name,
    'variableAxis',
  );
  assert.equal(registry.resolve(fakeInput({ dataset: { unknown: '1' } })), null);

  const png = registry.resolveNamed('pngPpi', fakeInput({ id: 'png-ppi' }));
  assert.deepEqual(png.parse(fakeInput({ id: 'png-ppi', value: '' })), {
    error: NUMERIC_FINITE_ERROR,
  });
  assert.deepEqual(png.parse(fakeInput({ id: 'png-ppi', value: '0' })), { value: 0 });
  const variableAxis = registry.resolveNamed(
    'variableAxis',
    fakeInput({ dataset: { variableAxis: 'wght' } }),
  );
  assert.deepEqual(variableAxis.parse(fakeInput({ value: ' ' })), {
    error: 'Enter a finite axis value',
  });
  assert.equal(variableAxis.format(700), '700');

  const enter = fakeInput({ dataset: { alignSpacing: '' } });
  assert.equal(registry.enterCommit(enter), true);
  assert.equal(enter.dispatched.length, 1);
  assert.equal(enter.dispatched[0].type, 'change');
  assert.equal(enter.dispatched[0].bubbles, true);

  const escape = fakeInput({ value: '', defaultValue: '17', dataset: {} });
  assert.equal(registry.escapeRestore(escape), true);
  assert.equal(escape.value, '17');
  assert.deepEqual(escaped, [escape]);
});

test('numeric-control-registry has no dependency cycle and never imports main.js', () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
  const read = (file) => fs.readFileSync(path.join(dir, file), 'utf8');
  const imports = (file) => {
    const source = read(file),
      found = [];
    for (const match of source.matchAll(/\bfrom\s+['"]\.\/([^'"]+)['"]/g)) found.push(match[1]);
    return found;
  };
  assert.ok(!imports('numeric-control-registry.js').includes('main.js'));
  const memo = new Map(),
    reachable = new Set();
  const collect = (file) => {
    if (reachable.has(file)) return;
    reachable.add(file);
    if (!memo.has(file)) memo.set(file, imports(file));
    for (const dependency of memo.get(file))
      if (fs.existsSync(path.join(dir, dependency))) collect(dependency);
  };
  collect('numeric-control-registry.js');
  assert.equal(reachable.has('main.js'), false, 'registry dependency closure must exclude main.js');
  // No dependency can reach back to the registry, so the new module is not part
  // of any dependency cycle. Older unrelated cycles elsewhere are out of scope.
  const seen = new Set();
  const reachesRegistry = (file) => {
    if (file === 'numeric-control-registry.js') return true;
    if (seen.has(file)) return false;
    seen.add(file);
    if (!memo.has(file)) memo.set(file, imports(file));
    return memo
      .get(file)
      .some(
        (dependency) => fs.existsSync(path.join(dir, dependency)) && reachesRegistry(dependency),
      );
  };
  for (const dependency of imports('numeric-control-registry.js'))
    assert.equal(
      reachesRegistry(dependency),
      false,
      `${dependency} must not depend back on numeric-control-registry.js`,
    );
  assert.ok(imports('main.js').includes('numeric-control-registry.js'));
});
