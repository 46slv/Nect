import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseFont } from '../src/fonts.js';
import { layoutText } from '../src/text-layout.js';
import { document, node, connect, evaluate, exportSVG } from '../src/core.js';

const bytes = fs.readFileSync(new URL('../public/fonts/DejaVuSans.ttf', import.meta.url));
const dejavu = parseFont(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const fonts = { default: dejavu };

function scene(text, writingMode = 'horizontal-tb') {
  const doc = document(),
    l = doc.layers[0],
    t = node('Text'),
    fill = node('Fill'),
    out = node('Output');
  t.id = 'missing-glyph-text';
  t.text = text;
  t.font = 'default';
  t.writingMode = writingMode;
  t.params.position.value = [180, 210];
  t.params.size.value = 64;
  fill.id = 'missing-glyph-fill';
  out.id = 'missing-glyph-out';
  l.nodes = [t, fill, out];
  l.output = out.id;
  connect(l, t.id, fill.id, 'path');
  connect(l, fill.id, out.id, 'path');
  return { doc, layer: l, text: t };
}

test('strict layout still refuses missing glyphs while the editor option shapes visible .notdef boxes', () => {
  const options = { position: [40, 80], size: 64 };
  assert.throws(
    () => layoutText(dejavu, 'A日本B', options),
    /Missing glyphs in selected font: 日 \(U\+65E5\)/,
  );
  const layout = layoutText(dejavu, 'A日本B', { ...options, allowMissingGlyphs: true });
  assert.deepEqual(
    layout.missingGlyphs.map(({ char, codePoint, sourceIndex }) => [char, codePoint, sourceIndex]),
    [
      ['日', 0x65e5, 1],
      ['本', 0x672c, 2],
    ],
  );
  assert.deepEqual(
    layout.glyphs.map((g) => g.id),
    [dejavu.charToGlyphIndex('A'), 0, 0, dejavu.charToGlyphIndex('B')],
  );
  assert.ok(layout.path.commands.length > 0);
  // The placeholder boxes are real outlines, not an empty path.
  for (const index of [1, 2]) {
    const glyph = layout.glyphs[index],
      box = layout.path.commands.slice(glyph.commandStart, glyph.commandEnd);
    assert.ok(box.length > 0, `missing character ${glyph.char} keeps a visible placeholder`);
  }
  const vertical = layoutText(dejavu, 'A日本B', {
    ...options,
    writingMode: 'vertical-rl',
    allowMissingGlyphs: true,
  });
  assert.equal(vertical.missingGlyphs.length, 2);
  assert.ok(vertical.path.commands.length > 0);
  assert.equal(vertical.glyphs.filter((g) => g.id === 0).length, 2);
});

test('missing-glyph editors keep the evaluated path and error together, and export stays refused', () => {
  const { doc, layer } = scene('A日本B');
  const first = evaluate(layer, fonts, doc.imageAssets, doc);
  assert.match(
    first.error,
    /Missing glyphs in selected font: 日 \(U\+65E5\), 本 \(U\+672C\)\. Load a font containing this character\./,
  );
  assert.ok(first.path?.contours?.length, 'the placeholder outline remains drawable');
  // Cached evaluation keeps both the visible path and the refusal reason.
  const cached = evaluate(layer, fonts, doc.imageAssets, doc);
  assert.equal(cached.error, first.error);
  assert.ok(cached.path?.contours?.length);
  assert.throws(() => exportSVG(doc, fonts), /Missing glyphs/);
  // The authored text is untouched and a supported edit clears the error.
  assert.equal(doc.layers[0].nodes.find((n) => n.type === 'Text').text, 'A日本B');
  doc.layers[0].nodes.find((n) => n.type === 'Text').text = 'AB';
  const repaired = evaluate(layer, fonts, doc.imageAssets, doc);
  assert.equal(repaired.error, null);
  assert.ok(repaired.path?.contours?.length);
  assert.match(exportSVG(doc, fonts), /<path/);
});
