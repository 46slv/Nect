import test from 'node:test';
import assert from 'node:assert/strict';
import {
  document,
  node,
  evaluate,
  CommandSession,
  serialize,
  deserialize,
  duplicateNodes,
} from '../src/core.js';

function fixture() {
  const doc = document(),
    layer = doc.layers[0];
  doc.schemaVersion = 65;
  const scalar = node('Value'),
    source = node('Toggle'),
    target = node('Toggle'),
    other = node('Toggle');
  scalar.id = 'scalar-id';
  source.id = 'bool-source';
  target.id = 'bool-target';
  other.id = 'other';
  source.params.value.value = true;
  target.params.value.source = source.id;
  target.params.value.expression = 'ref("scalar-id", "value")';
  layer.nodes.push(scalar, source, target, other);
  return { doc, layer, scalar, source, target, other };
}

test('schema 65 paused numeric reference remains loadable, evaluable, copyable and blocks promotion', () => {
  const { doc, layer, scalar, source, target, other } = fixture();
  const reopened = deserialize(serialize(doc));
  assert.equal(evaluate(reopened.layers[0], {}, {}, reopened).run(target.id), true);
  const copyLayer = reopened.layers[0];
  const copies = duplicateNodes(copyLayer, [scalar.id, source.id, target.id], {
    schemaVersion: 65,
  });
  const copiedTarget = copies.find((n) => n.type === 'Toggle' && n.params.value.expression);
  // Unsupported legacy fields were copied byte-for-byte, without remapping.
  assert.equal(copiedTarget.params.value.expression, target.params.value.expression);
  const session = new CommandSession(doc),
    before = serialize(session.snapshot());
  assert.throws(
    () =>
      session.dispatch({
        ...session.state,
        type: 'set-parameter-expression',
        payload: {
          layerId: layer.id,
          nodeId: other.id,
          key: 'value',
          expression: 'true',
        },
      }),
    /Legacy Boolean expressions/,
  );
  assert.equal(serialize(session.snapshot()), before);
});

test('schema 66 rejects a Boolean reference to a Scalar even when connected', () => {
  const { doc } = fixture();
  doc.schemaVersion = 66;
  assert.throws(() => deserialize(serialize(doc)), /Boolean/);
});
