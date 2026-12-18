import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CommandSession,
  blankDocument,
  blankLayer,
  deserialize,
  document,
  layer,
  serialize,
} from '../src/core.js';
import { appendBlankComposition } from '../src/artwork-creation.js';
import { migrateLegacyDocumentToCompositionProject } from '../src/composition-project-model.js';

test('new layers default to Layer N without colliding with project Composition names', () => {
  assert.equal(blankDocument().layers[0].name, 'Layer 1');
  assert.equal(document().layers[0].name, 'Layer 1');
  assert.equal(layer().name, 'Layer 1');
  assert.equal(blankLayer().name, 'Layer 1');
  const doc = blankDocument();
  appendBlankComposition(doc);
  appendBlankComposition(doc);
  assert.deepEqual(
    doc.layers.map((item) => item.name),
    ['Layer 1', 'Layer 2', 'Layer 3'],
  );
  appendBlankComposition(doc, { name: 'Keep explicit name' });
  assert.equal(doc.layers.at(-1).name, 'Keep explicit name');

  const session = new CommandSession(blankDocument()),
    send = (type, payload) => session.dispatch({ ...session.state, type, payload });
  const demo = send('create-demo-layer');
  assert.equal(session.snapshot().layers.find((item) => item.id === demo.layerId).name, 'Layer 2');
  const blank = send('create-blank-layer');
  assert.equal(session.snapshot().layers.find((item) => item.id === blank.layerId).name, 'Layer 3');
  const custom = send('create-demo-layer', { name: 'Custom demo' });
  assert.equal(
    session.snapshot().layers.find((item) => item.id === custom.layerId).name,
    'Custom demo',
  );
});

test('existing layer and project Composition names survive loading and migration unchanged', () => {
  const legacy = document();
  legacy.layers[0].name = 'Composition 1';
  legacy.layers.push(blankLayer('Composition 2'));
  const restored = deserialize(serialize(legacy));
  assert.deepEqual(
    restored.layers.map((item) => item.name),
    ['Composition 1', 'Composition 2'],
  );
  assert.deepEqual(
    deserialize(serialize(restored)).layers.map((item) => item.name),
    ['Composition 1', 'Composition 2'],
  );
  const project = migrateLegacyDocumentToCompositionProject(legacy);
  assert.equal(project.compositions[0].name, 'Composition 1');
  assert.deepEqual(
    project.compositions[0].layers.map((item) => item.name),
    ['Composition 1', 'Composition 2'],
  );
});
