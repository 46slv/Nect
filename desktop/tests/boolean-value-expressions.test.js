import { duplicateLayerGeneric } from '../src/artwork-duplication.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  document,
  node,
  evaluate,
  CommandSession,
  serialize,
  deserialize,
  expressionReferenceTargets,
  duplicateNodes,
} from '../src/core.js';
function fixture() {
  const doc = document(),
    layer = doc.layers[0],
    a = node('Toggle'),
    b = node('Toggle');
  layer.nodes.push(a, b);
  a.params.value.value = false;
  b.params.value.value = true;
  const s = new CommandSession(doc);
  const send = (type, payload = {}) =>
    s.dispatch({
      ...s.state,
      type,
      payload: { layerId: layer.id, nodeId: b.id, key: 'value', ...payload },
    });
  const q = () => s.snapshot().layers[0].nodes.find((n) => n.id === b.id).params.value;
  const result = () => evaluate(s.snapshot().layers[0]).run(b.id);
  return { s, send, q, result, a, b };
}
test('Boolean expressions preserve authored base, typed references, history and serialization', () => {
  const { s, send, q, result, a, b } = fixture();
  assert.ok(
    expressionReferenceTargets(s.snapshot().layers[0], b.id, 'Boolean').some(
      (t) => t.nodeId === a.id && t.key === 'value',
    ),
  );
  send('set-parameter-expression', { expression: `!ref("${a.id}", "value") && value` });
  assert.equal(s.snapshot().schemaVersion, 66);
  assert.equal(result(), true);
  send('set-parameter-base', { value: false });
  assert.equal(result(), false);
  assert.equal(q().value, false);
  send('undo');
  assert.equal(result(), true);
  send('redo');
  assert.equal(result(), false);
  assert.equal(deserialize(serialize(s.snapshot())).schemaVersion, 66);
  for (const invalid of ['1', 'value + 1', 'true || 1', `ref("${a.id}", "value", "x")`])
    assert.throws(() => send('set-parameter-expression', { expression: invalid }));
  assert.throws(() => send('set-parameter-expression', { expression: `ref("${b.id}", "value")` }));
});
test('Boolean wire takes precedence and disconnect resumes expression', () => {
  const { send, q, result, a } = fixture();
  send('set-parameter-expression', { expression: '!value' });
  assert.equal(result(), false);
  send('connect', { sourceId: a.id });
  assert.equal(result(), false);
  send('set-parameter-base', { value: false });
  assert.equal(result(), false);
  send('disconnect');
  assert.equal(result(), true);
  assert.equal(q().expression, '!value');
});
import { createCompositionSessionOwner } from '../src/composition-session-owner-core.js';
import {
  migrateLegacyDocumentToCompositionProject,
  serializeCompositionProject,
  deserializeCompositionProject,
} from '../src/composition-project-model.js';
test('project schema promotion and legacy opaque Boolean protection cover all compositions', () => {
  const doc = document(),
    layer = doc.layers[0],
    toggle = node('Toggle');
  layer.nodes.push(toggle);
  const project = migrateLegacyDocumentToCompositionProject(doc),
    owner = createCompositionSessionOwner(project);
  owner.dispatch({
    ...owner.state,
    type: 'set-parameter-expression',
    payload: { layerId: layer.id, nodeId: toggle.id, key: 'value', expression: '!value' },
  });
  const saved = owner.projectSnapshot();
  assert.equal(saved.schemaVersion, 66);
  assert.equal(deserializeCompositionProject(serializeCompositionProject(saved)).schemaVersion, 66);
  const old = migrateLegacyDocumentToCompositionProject(doc),
    inactive = structuredClone(old.compositions[0]);
  inactive.id = 'another';
  inactive.layers[0].id = 'another-layer';
  const oldOutput = inactive.layers[0].output;
  inactive.layers[0].nodes.forEach((n, i) => {
    const prior = n.id;
    n.id = 'another-node-' + i;
    if (prior === oldOutput) inactive.layers[0].output = n.id;
    for (const q of Object.values(n.params)) if (q.source) delete q.source;
  });
  inactive.layers[0].nodes.find((n) => n.type === 'Toggle').params.value.expression = '1';
  old.compositions.push(inactive);
  const guarded = createCompositionSessionOwner(old);
  assert.throws(
    () =>
      guarded.dispatch({
        ...guarded.state,
        type: 'set-parameter-expression',
        payload: { layerId: layer.id, nodeId: toggle.id, key: 'value', expression: 'true' },
      }),
    /Legacy Boolean expressions/,
  );
  assert.equal(guarded.projectSnapshot().schemaVersion, old.schemaVersion);
});

test('effective Boolean references track upstream changes and reject incompatible types atomically', () => {
  const { s, send, result, a } = fixture();
  send('set-parameter-expression', { expression: `ref("${a.id}", "value") || value` });
  send('set-parameter-base', { value: false });
  assert.equal(result(), false);
  send('set-parameter', { nodeId: a.id, value: true });
  assert.equal(result(), true);
  send('set-parameter', { nodeId: a.id, value: false });
  assert.equal(result(), false);
  const scalar = node('Value');
  const doc = s.snapshot();
  doc.layers[0].nodes.push(scalar);
  const next = new CommandSession(doc);
  const before = serialize(next.snapshot());
  assert.throws(
    () =>
      next.dispatch({
        ...next.state,
        type: 'set-parameter-expression',
        payload: {
          layerId: doc.layers[0].id,
          nodeId: a.id,
          key: 'value',
          expression: `ref("${scalar.id}", "value")`,
        },
      }),
    /Boolean/,
  );
  assert.equal(serialize(next.snapshot()), before);
});

test('copying nodes and artwork remaps local Boolean references without changing original', () => {
  const { s, send, a, b } = fixture();
  send('set-parameter-expression', { expression: `!ref("${a.id}", "value")` });
  const doc = s.snapshot(),
    layer = doc.layers[0];
  const [ca, cb] = duplicateNodes(layer, [a.id, b.id], { schemaVersion: doc.schemaVersion });
  assert.equal(cb.params.value.expression, `!ref("${ca.id}", "value")`);
  assert.equal(evaluate(layer).parameterValue(cb.id, 'value'), true);
  const { layerId } = duplicateLayerGeneric(doc, layer.id);
  const copy = doc.layers.find((item) => item.id === layerId);
  const ct = copy.nodes[layer.nodes.findIndex((n) => n.id === b.id)];
  const at = copy.nodes[layer.nodes.findIndex((n) => n.id === a.id)];
  assert.equal(ct.params.value.expression, `!ref("${at.id}", "value")`);
});
