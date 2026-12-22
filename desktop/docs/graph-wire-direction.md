# Graph wire direction marker contract

Source: `desktop/src/graph-wire-path.js`, `desktop/src/graph-render.js`,
`desktop/src/graph-wire-anchor.js`.

The graph draws a directed wire from one output anchor to one input anchor. Anchors
keep the PR #362 contract: a rendered port uses its socket center; a collapsed
node uses its header's left/right edge; a closed `<details>` section uses its
summary edge. Wire rendering never changes these anchor coordinates.

## Straight lead and marker placement

The SVG direction marker (`#graph-wire-direction`) is placed with `orient="auto"`
and `refX="13"`. Its 7 px triangle spans from 12 px to 5 px behind the path
endpoint, so a socket marker clears the 6 px socket circle while its tip touches
the circle border. The marker is only aligned with the wire when those final
12 px are straight. Every ordinary forward wire therefore ends with a straight
`L` segment of exactly 12 px:

- normal edges blend the arrival direction toward horizontal as the horizontal
  gap grows (`dx >= 96` is exactly horizontal); narrow lateral gaps keep a
  chord-aligned approach clamped to 75° so the arrow base stays inside the card
  gap and the wire does not hook sharply into a horizontal tail;
- the cubic's control points are bounded by the source and the start of the
  straight lead, so the curve never overshoots outside the gap;
- a collapsed node header has no socket circle. It uses
  `#graph-wire-direction-header` (`refX="9"`), whose tip lands 1 px left of the
  header edge (the card's outer border) and whose base still lies on the
  straight 12 px lead. Closed summary rows keep the socket marker and the
  summary-edge anchor unchanged.

Repeater links in a manually arranged graph keep their existing orthogonal
obstacle-avoiding route (`M x,y H x1 V row H x2 V yy H xx`); its final `H`
segment is already the 12 px straight lead.

## Reverse connections

When the source output is not to the left of the target input, the wire wraps
around the cards instead of tunnelling behind them. With card bounds it uses
the existing validated row search around source, target and other cards in the
corridor; without usable card bounds it wraps around the anchors' right/top or
bottom side. The final segment is always a 12 px horizontal lead into the
target anchor.

## Live preview

`graphWirePreviewPath` has no direction marker. Forward pointers reuse the same
cubic and 12 px straight lead as a stored wire; a pointer left of the source keeps
the previous smooth direct loop. The preview still starts at the source output
anchor and ends exactly at the pointer in graph space, at every zoom level.

## Coverage

- `tests/graph-wire-path.test.js`: close-gap arrow base containment, normal
  horizontal/diagonal lead, arrival-angle continuity, reverse wrap avoidance,
  repeater route compatibility and preview endpoints.
- `tests/graph-wire-anchor.test.js`: anchor coordinates and header/summary edge
  metadata.
- `tests/graph-wire-collapsed-anchor-dom.test.js`: anchor contract, marker
  selection and straight lead through disclosure/collapse redraws.
- `tests/graph-wire-direction.e2e.js`: real Chrome close-gap Boolean A/B,
  normal/steep/reverse wires, collapsed header marker and 50/100/150% live
  preview geometry.
- Existing `tests/graph-wire-collapsed-anchor.e2e.js`, `tests/editor.e2e.js`,
  `tests/wiring.e2e.js` and `tests/graph-interaction-feedback.e2e.js` continue
  to cover the anchor, border-socket, preview and auto-pan contracts.
