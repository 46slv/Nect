import assert from 'node:assert/strict';
import test from 'node:test';
import {
  boundsFromPathBounds,
  formatDragDelta,
  formatMeasureLength,
  formatMeasureNumber,
  measureArtboardEdges,
  measureBetweenBounds,
  measureHoverSize,
  roundMeasure,
  toMeasureBounds,
  unionMeasureBounds,
} from '../src/measure-guides.js';

const near = (actual, expected, message = '', tolerance = 1e-6) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}${message ? ': ' : ''}${actual} != ${expected}`,
  );

test('measure formatting rounds to two decimals, normalizes -0 and follows artboard units', () => {
  assert.equal(roundMeasure(-0.004), 0);
  assert.ok(Object.is(roundMeasure(-0.004), 0));
  assert.equal(roundMeasure(1.005), 1.01);
  assert.equal(roundMeasure(12.345), 12.35);
  assert.equal(formatMeasureNumber(-0.001, 'px'), '0');
  assert.equal(formatMeasureNumber(120, 'px'), '120');
  assert.equal(formatMeasureNumber(12.5, 'px'), '12.5');
  assert.equal(formatMeasureNumber(-30.25, 'px'), '-30.25');
  assert.equal(formatMeasureLength(240, 'px'), '240 px');
  // 96 document px per inch: 240 px = 63.5 mm = 6.35 cm.
  assert.equal(formatMeasureNumber(240, 'mm'), '63.5');
  assert.equal(formatMeasureNumber(240, 'cm'), '6.35');
  assert.equal(formatMeasureLength(96, 'mm'), '25.4 mm');
  assert.equal(formatMeasureLength(480, 'cm'), '12.7 cm');
  assert.throws(() => roundMeasure(NaN));
  assert.throws(() => formatMeasureNumber(10, 'in'));
});

test('bounds helpers convert path bounds, validate rectangles and union selections', () => {
  assert.deepEqual(
    boundsFromPathBounds([
      [10, 60, 110],
      [20, 50, 80],
    ]),
    {
      x: 10,
      y: 20,
      width: 100,
      height: 60,
    },
  );
  const bounds = toMeasureBounds({ x: 10, y: 20, width: 100, height: 60 });
  assert.equal(bounds.right, 110);
  assert.equal(bounds.bottom, 80);
  assert.equal(bounds.cx, 60);
  assert.equal(bounds.cy, 50);
  assert.deepEqual(
    unionMeasureBounds([
      { x: 0, y: 10, width: 20, height: 10 },
      { x: 50, y: 40, width: 30, height: 20 },
    ]),
    { x: 0, y: 10, width: 80, height: 50 },
  );
  assert.equal(unionMeasureBounds([]), null);
  for (const invalid of [
    null,
    [],
    { x: 0, y: 0, width: -1, height: 10 },
    { x: NaN, y: 0, width: 10, height: 10 },
    { x: '0', y: 0, width: 10, height: 10 },
  ])
    assert.throws(() => toMeasureBounds(invalid));
  assert.throws(() => boundsFromPathBounds([[0, 0, 10]]));
});

test('Alt-hover size measurement reports W x H and position in document units', () => {
  const size = measureHoverSize({ x: 100, y: 80, width: 240, height: 160 }, 'px');
  assert.equal(size.kind, 'size');
  assert.equal(size.width, 240);
  assert.equal(size.height, 160);
  assert.deepEqual(
    size.chips.map((chip) => [chip.id, chip.text]),
    [
      ['size', 'W 240 px × H 160 px'],
      ['position', 'X 100 px · Y 80 px'],
    ],
  );
  assert.deepEqual(size.guides, []);
  assert.deepEqual(size.outlines, [
    { role: 'target', rect: { x: 100, y: 80, width: 240, height: 160 } },
  ]);
  const mm = measureHoverSize({ x: 96, y: 0, width: 240, height: 96 }, 'mm');
  assert.deepEqual(
    mm.chips.map((chip) => chip.text),
    ['W 63.5 mm × H 25.4 mm', 'X 25.4 mm · Y 0 mm'],
  );
  assert.throws(() => measureHoverSize({ x: 0, y: 0, width: -2, height: 4 }));
});

test('two shapes measure horizontal, vertical and diagonal gaps between facing edges', () => {
  const horizontal = measureBetweenBounds(
    { x: 100, y: 100, width: 200, height: 100 },
    { x: 400, y: 130, width: 120, height: 80 },
  );
  assert.equal(horizontal.kind, 'distance');
  assert.equal(horizontal.overlapping, false);
  assert.equal(horizontal.gapX, 100);
  assert.equal(horizontal.gapY, null);
  assert.deepEqual(
    horizontal.chips.map((chip) => [chip.id, chip.text]),
    [['gap-x', 'X gap 100 px']],
  );
  assert.deepEqual(horizontal.guides, [
    { id: 'gap-x', axis: 'x', from: [300, 165], to: [400, 165], value: 100 },
  ]);
  assert.deepEqual(
    horizontal.outlines.map((outline) => outline.role),
    ['selected', 'target'],
  );

  const vertical = measureBetweenBounds(
    { x: 100, y: 100, width: 200, height: 100 },
    { x: 140, y: 260, width: 120, height: 80 },
  );
  assert.equal(vertical.gapX, null);
  assert.equal(vertical.gapY, 60);
  assert.deepEqual(
    vertical.chips.map((chip) => [chip.id, chip.text]),
    [['gap-y', 'Y gap 60 px']],
  );
  assert.deepEqual(vertical.guides, [
    { id: 'gap-y', axis: 'y', from: [200, 200], to: [200, 260], value: 60 },
  ]);

  const diagonal = measureBetweenBounds(
    { x: 100, y: 100, width: 100, height: 100 },
    { x: 260, y: 250, width: 80, height: 60 },
  );
  assert.equal(diagonal.gapX, 60);
  assert.equal(diagonal.gapY, 50);
  assert.deepEqual(
    diagonal.chips.map((chip) => [chip.id, chip.text]),
    [
      ['gap-x', 'X gap 60 px'],
      ['gap-y', 'Y gap 50 px'],
    ],
  );
  assert.deepEqual(diagonal.guides, [
    { id: 'gap-x', axis: 'x', from: [200, 225], to: [260, 225], value: 60 },
    { id: 'gap-y', axis: 'y', from: [230, 200], to: [230, 250], value: 50 },
  ]);

  const leftward = measureBetweenBounds(
    { x: 400, y: 100, width: 100, height: 100 },
    { x: 100, y: 120, width: 120, height: 40 },
  );
  assert.equal(leftward.gapX, 180);
  assert.equal(leftward.guides[0].from[0], 220);
  assert.equal(leftward.guides[0].to[0], 400);

  const mm = measureBetweenBounds(
    { x: 0, y: 0, width: 96, height: 96 },
    { x: 192, y: 0, width: 96, height: 96 },
    'mm',
  );
  assert.equal(mm.chips[0].text, 'X gap 25.4 mm');
});

test('overlapping shapes show ΔX / ΔY offsets instead of gaps', () => {
  const overlap = measureBetweenBounds(
    { x: 100, y: 100, width: 200, height: 160 },
    { x: 140, y: 130, width: 200, height: 160 },
  );
  assert.equal(overlap.kind, 'distance');
  assert.equal(overlap.overlapping, true);
  assert.equal(overlap.gapX, null);
  assert.equal(overlap.gapY, null);
  assert.equal(overlap.dx, 40);
  assert.equal(overlap.dy, 30);
  assert.equal(overlap.centerDx, 40);
  assert.equal(overlap.centerDy, 30);
  assert.deepEqual(
    overlap.chips.map((chip) => [chip.id, chip.text]),
    [
      ['offset-x', 'ΔX 40 px'],
      ['offset-y', 'ΔY 30 px'],
    ],
  );
  assert.deepEqual(overlap.guides, [
    { id: 'offset-x', axis: 'x', from: [100, 100], to: [140, 100], value: 40 },
    { id: 'offset-y', axis: 'y', from: [140, 100], to: [140, 130], value: 30 },
  ]);

  const contained = measureBetweenBounds(
    { x: 100, y: 100, width: 300, height: 200 },
    { x: 150, y: 120, width: 100, height: 50 },
  );
  assert.equal(contained.overlapping, true);
  assert.equal(contained.dx, 50);
  assert.equal(contained.dy, 20);

  const touching = measureBetweenBounds(
    { x: 0, y: 0, width: 100, height: 100 },
    { x: 100, y: 0, width: 100, height: 100 },
  );
  assert.equal(touching.overlapping, false);
  assert.equal(touching.gapX, 0);
  assert.equal(touching.chips[0].text, 'X gap 0 px');
});

test('selected bounds measure distance to every artboard edge', () => {
  const edges = measureArtboardEdges(
    { x: 100, y: 80, width: 240, height: 160 },
    { width: 900, height: 600 },
    'px',
  );
  assert.equal(edges.kind, 'edges');
  assert.deepEqual(edges.distances, { left: 100, right: 560, top: 80, bottom: 360 });
  assert.deepEqual(
    edges.chips.map((chip) => [chip.id, chip.text]),
    [
      ['edge-left', 'Left 100 px'],
      ['edge-right', 'Right 560 px'],
      ['edge-top', 'Top 80 px'],
      ['edge-bottom', 'Bottom 360 px'],
    ],
  );
  assert.deepEqual(
    edges.guides.map((guide) => [guide.id, guide.from, guide.to, guide.value]),
    [
      ['edge-left', [0, 160], [100, 160], 100],
      ['edge-right', [340, 160], [900, 160], 560],
      ['edge-top', [220, 0], [220, 80], 80],
      ['edge-bottom', [220, 240], [220, 600], 360],
    ],
  );
  assert.deepEqual(edges.outlines, [
    { role: 'selected', rect: { x: 100, y: 80, width: 240, height: 160 } },
  ]);
  assert.throws(() => measureArtboardEdges({ x: 0, y: 0, width: 1, height: 1 }, null));
  assert.throws(() =>
    measureArtboardEdges({ x: 0, y: 0, width: 1, height: 1 }, { width: 0, height: 10 }),
  );
  const mm = measureArtboardEdges(
    { x: 96, y: 0, width: 96, height: 96 },
    { width: 384, height: 192 },
    'mm',
  );
  assert.equal(mm.chips[0].text, 'Left 25.4 mm');
});

test('drag delta formatting keeps document units and two-decimal rounding', () => {
  assert.equal(formatDragDelta([120, -30], 'px'), 'ΔX 120 px · ΔY -30 px');
  assert.equal(formatDragDelta([0.004, -0.004], 'px'), 'ΔX 0 px · ΔY 0 px');
  assert.equal(formatDragDelta([96, 48], 'mm'), 'ΔX 25.4 mm · ΔY 12.7 mm');
  assert.equal(formatDragDelta([12.345, 67.891], 'cm'), 'ΔX 0.33 cm · ΔY 1.8 cm');
  assert.throws(() => formatDragDelta([NaN, 0]));
  assert.throws(() => formatDragDelta([1]));
});
