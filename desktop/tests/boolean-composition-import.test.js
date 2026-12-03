import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blankDocument,
  CommandSession,
  connect,
  deserialize,
  evaluate,
  exportSVG,
  node,
  serialize,
} from '../src/core.js';
import {
  activeCompositionDocument,
  deserializeCompositionProject,
  migrateLegacyDocumentToCompositionProject,
  serializeCompositionProject,
} from '../src/composition-project-model.js';
import { prepareProjectCompositionImport } from '../src/composition-project-import.js';
import { prepareCompositionImport } from '../src/project-composition-import.js';
import { BOOLEAN_EXPRESSION_SCHEMA_VERSION } from '../src/curve-point-reference.js';

function drawing(source = 'false') {
  const doc = blankDocument();
  const layer = doc.layers[0];
  const circle = node('Circle');
  const closure = node('Set Closure');
  const fill = node('Fill');
  layer.nodes.unshift(circle, closure, fill);
  connect(layer, circle.id, closure.id, 'path');
  connect(layer, closure.id, fill.id, 'path');
  connect(layer, fill.id, layer.output, 'path');
  closure.params.closed.expression = source;
  doc.schemaVersion = BOOLEAN_EXPRESSION_SCHEMA_VERSION;
  return { doc, layer };
}

function assertRendered(doc, expectedSvg) {
  const layer = doc.layers.find((item) => item.nodes.some((n) => n.type === 'Set Closure'));
  const closure = layer.nodes.find((n) => n.type === 'Set Closure');
  const result = evaluate(layer, {}, {}, doc);
  assert.equal(result.parameterValue(closure.id, 'closed'), false);
  assert.equal(exportSVG(doc), expectedSvg);
}

test('outer Composition import promotes for a Boolean expression and preserves rendering after save and reopen', () => {
  const { doc } = drawing();
  const svg = exportSVG(doc);
  assert.match(svg, /<path\b/);
  const source = migrateLegacyDocumentToCompositionProject(doc);
  const destination = migrateLegacyDocumentToCompositionProject(blankDocument());
  const { project, compositionId } = prepareProjectCompositionImport(
    destination,
    source,
    source.compositions[0].id,
  );
  assert.equal(project.schemaVersion, BOOLEAN_EXPRESSION_SCHEMA_VERSION);
  assertRendered(activeCompositionDocument(project, compositionId), svg);
  const reopened = deserializeCompositionProject(serializeCompositionProject(project));
  assertRendered(activeCompositionDocument(reopened, compositionId), svg);
});

test('legacy Document import promotes for a Boolean expression and preserves rendering after save and reopen', () => {
  const { doc, layer } = drawing();
  const svg = exportSVG(doc);
  assert.match(svg, /<path\b/);
  const imported = prepareCompositionImport(blankDocument(), serialize(doc), layer.id);
  assert.equal(imported.schemaVersion, BOOLEAN_EXPRESSION_SCHEMA_VERSION);
  assertRendered(imported, svg);
  assertRendered(deserialize(serialize(imported)), svg);
});

test('typed Boolean reference import remaps colliding local node IDs and keeps the drawing', () => {
  const { doc, layer } = drawing();
  const toggle = node('Toggle');
  toggle.params.value.value = false;
  layer.nodes.unshift(toggle);
  const closure = layer.nodes.find((n) => n.type === 'Set Closure');
  closure.params.closed.expression = `ref("${toggle.id}", "value")`;
  const withoutExpression = structuredClone(doc);
  withoutExpression.schemaVersion = BOOLEAN_EXPRESSION_SCHEMA_VERSION - 1;
  delete withoutExpression.layers[0].nodes.find((n) => n.id === closure.id).params.closed
    .expression;
  const source = migrateLegacyDocumentToCompositionProject(doc);
  const destination = migrateLegacyDocumentToCompositionProject(withoutExpression);
  const { project, compositionId } = prepareProjectCompositionImport(
    destination,
    source,
    source.compositions[0].id,
  );
  const reopened = deserializeCompositionProject(serializeCompositionProject(project));
  const imported = activeCompositionDocument(reopened, compositionId);
  const copy = imported.layers[0].nodes.find((n) => n.type === 'Toggle');
  assert.notEqual(copy.id, toggle.id);
  assert.equal(
    imported.layers[0].nodes.find((n) => n.type === 'Set Closure').params.closed.expression,
    `ref("${copy.id}", "value")`,
  );
  assertRendered(imported, exportSVG(doc));
});

function oldDocumentWithPresetExpression() {
  const doc = blankDocument();
  const layer = doc.layers[0];
  const toggle = node('Toggle');
  layer.nodes.push(toggle);
  const session = new CommandSession(doc);
  session.dispatch({
    ...session.state,
    type: 'save-node-preset',
    payload: { layerId: layer.id, nodeIds: [toggle.id], name: 'Legacy toggle' },
  });
  const saved = session.snapshot();
  saved.nodePresets[0].nodes[0].params.value.expression = '1';
  return saved;
}

test('Boolean promotion refuses old expressions in shared destination presets and inactive Compositions', () => {
  const { doc, layer } = drawing();
  const source = migrateLegacyDocumentToCompositionProject(doc);
  const old = oldDocumentWithPresetExpression();
  const destination = migrateLegacyDocumentToCompositionProject(old);
  const before = serializeCompositionProject(destination);
  const importProject = (target) =>
    prepareProjectCompositionImport(target, source, source.compositions[0].id);
  assert.throws(() => importProject(destination), /Legacy Boolean expressions/);
  assert.equal(serializeCompositionProject(destination), before);
  const plainBefore = serialize(old);
  assert.throws(
    () => prepareCompositionImport(old, serialize(doc), layer.id),
    /Legacy Boolean expressions/,
  );
  assert.equal(serialize(old), plainBefore);

  delete destination.nodePresets;
  const inactive = migrateLegacyDocumentToCompositionProject(drawing('1').doc).compositions[0];
  inactive.id = 'inactive-legacy';
  destination.compositions.push(inactive);
  assert.throws(() => importProject(destination), /Legacy Boolean expressions/);
});

test('importing from schema 66 promotes only if the selected data actually contains Boolean expressions', () => {
  const { doc } = drawing();
  const plain = blankDocument().layers[0];
  doc.layers.push(plain);
  const destination = oldDocumentWithPresetExpression();
  const documentImport = prepareCompositionImport(destination, serialize(doc), plain.id);
  assert.ok(documentImport.schemaVersion < BOOLEAN_EXPRESSION_SCHEMA_VERSION);
  assert.equal(documentImport.nodePresets[0].nodes[0].params.value.expression, '1');

  const source = migrateLegacyDocumentToCompositionProject(doc);
  const selected = { ...source.compositions[0], id: 'plain-selection', layers: [plain] };
  source.compositions[0].layers.pop();
  source.compositions.push(selected);
  const outerImport = prepareProjectCompositionImport(
    migrateLegacyDocumentToCompositionProject(destination),
    source,
    selected.id,
  );
  assert.ok(outerImport.project.schemaVersion < BOOLEAN_EXPRESSION_SCHEMA_VERSION);
  assert.equal(outerImport.project.nodePresets[0].nodes[0].params.value.expression, '1');
});

test('schema 66 import cannot activate opaque wrapper expressions from an earlier reference grammar', () => {
  const { doc } = drawing();
  const source = migrateLegacyDocumentToCompositionProject(doc);
  const destination = blankDocument();
  const scalar = node('Value');
  destination.layers[0].nodes.push(scalar);
  destination.schemaVersion = 64;
  scalar.params.value.expression = 'ref(componentComposition, malformed';
  const legacy = migrateLegacyDocumentToCompositionProject(destination);
  assert.deepEqual(deserializeCompositionProject(serializeCompositionProject(legacy)), legacy);
  assert.throws(
    () => prepareProjectCompositionImport(legacy, source, source.compositions[0].id),
    /Legacy opaque Component Composition reference/,
  );
});
