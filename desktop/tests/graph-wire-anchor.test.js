import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import {
  enclosingClosedDetails,
  graphAnchor,
  headerAnchor,
  isPortRendered,
  resolvePortAnchor,
  sectionAnchor,
} from '../src/graph-wire-anchor.js';

const win = new Window({ url: 'http://localhost:5173' });
const box = (element, left, top, width, height) =>
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      x: left,
      y: top,
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
    }),
  });
const make = (html) => {
  const root = win.document.createElement('div');
  root.innerHTML = html;
  return root;
};
const near = (actual, expected) => {
  assert.ok(
    actual && Math.abs(actual.x - expected.x) < 1e-9 && Math.abs(actual.y - expected.y) < 1e-9,
    JSON.stringify({ actual, expected }),
  );
};

test('graph wire anchor: a rendered port uses its own center', () => {
  const root = make(
    '<section class="node"><div class="node-head"></div><div class="field"><button class="input"></button></div></section>',
  );
  const node = root.querySelector('.node');
  const head = node.querySelector('.node-head');
  const input = node.querySelector('.input');
  box(node, 100, 100, 264, 200);
  box(head, 101, 101, 262, 38);
  box(input, 90, 150, 12, 12);
  near(resolvePortAnchor(input, 'input'), { x: 96, y: 156 });
  assert.equal(resolvePortAnchor(input, 'input').edge, undefined);
  near(headerAnchor(node, 'input'), { x: 101, y: 120 });
  near(headerAnchor(node, 'output'), { x: 363, y: 120 });
});

test('graph wire anchor: a closed disclosure row anchors at its summary left or right edge', () => {
  const root = make(
    '<section class="node"><div class="node-head"></div><details class="tangent-circle-row"><summary></summary><div class="field"><button class="input"></button></div></details></section>',
  );
  const node = root.querySelector('.node');
  const details = node.querySelector('details');
  const summary = details.querySelector('summary');
  const input = details.querySelector('.input');
  box(node, 376, 639, 264, 420);
  box(node.querySelector('.node-head'), 377, 640, 262, 38);
  box(summary, 386, 949, 244, 30);
  // Chromium can retain a non-zero, stale layout box below the card for
  // content hidden by a closed <details>.
  box(input, 370, 1088, 12, 12);
  details.open = false;
  assert.equal(enclosingClosedDetails(input), details);
  assert.equal(isPortRendered(input), false);
  near(sectionAnchor(details, 'input'), { x: 386, y: 964 });
  near(sectionAnchor(details, 'output'), { x: 630, y: 964 });
  near(resolvePortAnchor(input, 'input'), { x: 386, y: 964 });
  assert.equal(resolvePortAnchor(input, 'input').edge, 'summary');

  details.open = true;
  assert.equal(enclosingClosedDetails(input), null);
  assert.equal(isPortRendered(input), true);
  near(resolvePortAnchor(input, 'input'), { x: 376, y: 1094 });
  assert.equal(resolvePortAnchor(input, 'input').edge, undefined);
});

test('graph wire anchor: nested closed disclosures resolve to the outermost summary', () => {
  const doc = win.document;
  const node = doc.createElement('section');
  node.className = 'node';
  const head = doc.createElement('div');
  head.className = 'node-head';
  const outer = doc.createElement('details');
  outer.id = 'outer';
  const outerSummary = doc.createElement('summary');
  outerSummary.id = 'outer-summary';
  const inner = doc.createElement('details');
  inner.id = 'inner';
  const innerSummary = doc.createElement('summary');
  innerSummary.id = 'inner-summary';
  const summaryPort = doc.createElement('button');
  summaryPort.id = 'summary-port';
  outerSummary.append(summaryPort);
  const input = doc.createElement('button');
  input.className = 'input';
  inner.append(innerSummary, input);
  outer.append(outerSummary, inner);
  node.append(head, outer);
  doc.body.append(node);
  box(node, 10, 20, 264, 300);
  box(head, 11, 21, 262, 38);
  box(outerSummary, 20, 70, 244, 30);
  box(innerSummary, 25, 120, 234, 30);
  box(input, 5, 400, 12, 12);
  near(resolvePortAnchor(input, 'input'), { x: 20, y: 85 });
  // A port inside the closed section's own summary stays rendered.
  box(summaryPort, 120, 76, 12, 12);
  assert.equal(enclosingClosedDetails(summaryPort), null);
  near(resolvePortAnchor(summaryPort, 'input'), { x: 126, y: 82 });
  node.remove();
});

test('graph wire anchor: a collapsed node replaces non-header ports with the header edge', () => {
  const root = make(
    '<section class="node collapsed"><div class="node-head"><button class="output"></button></div><div class="compact-field"><button class="input"></button></div></section>',
  );
  const node = root.querySelector('.node');
  const head = node.querySelector('.node-head');
  const input = node.querySelector('.input');
  const output = node.querySelector('.output');
  box(node, 100, 100, 264, 120);
  box(head, 101, 101, 262, 38);
  // Compact-field sockets remain visible below the header.
  box(input, 94, 150, 12, 12);
  box(output, 354, 114, 12, 12);
  near(resolvePortAnchor(input, 'input'), { x: 101, y: 120 });
  assert.equal(resolvePortAnchor(input, 'input').edge, 'header');
  near(resolvePortAnchor(output, 'output'), { x: 360, y: 120 });
  assert.equal(resolvePortAnchor(output, 'output').edge, undefined);
});

test('graph wire anchor: unrendered or hidden ports fall back to the node header', () => {
  const root = make(
    '<section class="node"><div class="node-head"></div><div class="field"><button class="input"></button></div></section>',
  );
  const node = root.querySelector('.node');
  const input = node.querySelector('.input');
  box(node, 100, 100, 264, 200);
  box(node.querySelector('.node-head'), 101, 101, 262, 38);
  box(input, 0, 0, 0, 0);
  assert.equal(isPortRendered(input), false);
  near(resolvePortAnchor(input, 'input'), { x: 101, y: 120 });
  assert.equal(resolvePortAnchor(input, 'input').edge, 'header');
  box(input, 94, 150, 12, 12);
  input.hidden = true;
  assert.equal(isPortRendered(input), false);
  near(resolvePortAnchor(input, 'input'), { x: 101, y: 120 });
  assert.equal(resolvePortAnchor(input, 'input').edge, 'header');
});

test('graph wire anchor: viewport points convert through zoom and graph origin', () => {
  const source = { x: 166, y: 266 };
  const at66 = graphAnchor({ left: 100, top: 200, width: 2400, height: 1600 }, 0.66, source);
  assert.ok(Math.abs(at66[0] - 100) < 1e-9 && Math.abs(at66[1] - 100) < 1e-9);
  const at150 = graphAnchor({ x: 43, y: 87 }, 1.5, { x: 193, y: 237 });
  assert.ok(Math.abs(at150[0] - 100) < 1e-9 && Math.abs(at150[1] - 100) < 1e-9);
});
