# Canvas tools and December editing contracts

_Last verified against `main` at `56608b18` (2026-12-21, PRs #364–#372)._

This document aggregates the contract for the December canvas/editing features: artwork Quick Properties, Eyedropper, gradient artwork move/edit, gradient canvas handles, Illustrator shortcuts and batch Lock/Hide/Group, Stroke arrowheads, Rectangle Live Corners and the read-only measurement overlay. Each section records the supported scope, safety/refusal rules, non-goals and the focused tests. These contracts extend — and do not replace — the older per-node documents ([linear-gradient-fill.md](linear-gradient-fill.md), [radial-gradient-fill.md](radial-gradient-fill.md), [angular-gradient.md](angular-gradient.md), [artwork-workflow.md](artwork-workflow.md), [artwork-duplication.md](artwork-duplication.md), [artwork-alignment.md](artwork-alignment.md), [artwork-distribution.md](artwork-distribution.md), [transform-canvas-handles.md](transform-canvas-handles.md)).

_Curve freeze repair: no separate Curve-freeze fix PR is included in `main` at `56608b18`; this document therefore records no extra defense contract for it. PR #362 fixed collapsed-node wire anchors only._

## Shared editing rules

- Every authoring action goes through the existing typed `CommandSession` dispatch (`set-parameter`, `set-layers-state`, artwork move/duplicate commands, folder commands); pure resolvers never mutate documents, evaluation caches or History.
- One completed gesture/command is one Undo step; Escape, pointer cancellation, capture loss and window blur roll back previews. Live previews use detached Session preview documents; committed history is untouched until release/commit.
- Parameter/node/layer locks, bypassed nodes and connected or expression-driven parameters are read-only and surface an explicit human-readable reason. Unsupported routes are refused, never silently approximated.
- Canvas overlays (gradient handles, corner handles, measurement overlay, guides) live outside the exported `.artboard` and never appear in SVG/PNG output or JSON.

---

## 1. Artwork Quick Properties and Fill + Stroke move/duplicate (PR #364)

Source: `desktop/src/artwork-quick-controls.js`, `desktop/src/artwork-move-target.js`, `desktop/src/main.js` (`artworkQuickControlsMarkup`, `inspectorMarkup`).

### Supported route

Quick Properties appears in Inspector when exactly one artwork layer is selected on the active layer. It resolves one linear visible route:

```text
generator -> [one Transform] -> { Fill and/or Stroke, or [Fill] -> one Gradient Fill -> [Stroke] } -> Output
```

- Generators: `Rectangle`, `Ellipse`, `Circle`, `Polygon`, `Star`, `Text`, `Curve`, `Multi Path`.
- Paint chains accepted: `Fill`, `Stroke`, `Fill > Stroke`, `Stroke > Fill`; or with one gradient: `Gradient`, `Fill > Gradient`, `Gradient > Stroke`, `Fill > Gradient > Stroke`.
- Disconnected extra nodes do not affect the route. The final Output must be `Output` (not `Image Output`) and connected through the literal paint chain.
- Exposed fields:

| Target     | Fields                                                                                                                                                                              |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rectangle  | `size` (`Width × height`, axes width/height), `cornerRadius` (legacy omission displays default 0; first edit authors it)                                                            |
| Ellipse    | `size` (`Width × height`, axes width/height)                                                                                                                                        |
| Circle     | `radius`                                                                                                                                                                            |
| Polygon    | `radius`, `sides`                                                                                                                                                                   |
| Star       | `points`, `outerRadius`, `innerRadius`                                                                                                                                              |
| Text       | `size`, `letterSpacing`, `lineSpacing`                                                                                                                                              |
| Curve      | geometry fields: none (Fill/Stroke still exposed)                                                                                                                                   |
| Multi Path | geometry fields: none (Fill/Stroke still exposed)                                                                                                                                   |
| Transform  | optional one before paint; `rotation`, `scale` (only descriptors present on the node)                                                                                               |
| Fill       | `color`                                                                                                                                                                             |
| Stroke     | `color`, `width`, plus the existing `strokeControls` style controls (preset, cap, join, dash, start/end markers)                                                                    |
| Gradient   | Linear: `startColor`, `endColor`; Radial: `startColor`, `endColor`, `radius`; Angular: `startColor`, `color1`, `position1`, `color2`, `position2`, `endColor`, `angle`, `clockwise` |

### Refusals and fallback

- Locked layer/node/parameter, bypassed route node, hidden/guide layer, missing Output/source or invalid parameters return a one-line reason. When a specific node is responsible, `Select node in graph` focuses it (`focusNodeId`).
- Gradient coordinates (`start`/`end` or `center`) must be literal finite Vector2 values with `locked === false`, no source/sourcePort and empty expression. Connected/locked/expression-driven coordinates return the reason and hand the user to the Gradient Fill node instead of rendering half-editable handles. Other driven/expression/locked paint parameters remain on the route and are rendered read-only by the existing `field()` safety contract.
- Unsupported nodes/routes: Geometry Repeater, Mask, Join Geometry, Boolean, multiple Fill/Stroke/Gradient nodes, Transform after paint (`paintMode`), unsupported paint order. Disconnected nodes are untouched.
- Quick Properties edits use the shared field gesture contract: live preview, one Undo/Redo, focus preserved across re-render. Duplicate block causes shared with whole-artwork Move are shown once instead of repeating the same reason.

### Fill + Stroke move/duplicate support

`resolveArtworkMoveTarget` and `Duplicate in place` now accept routes with a single Fill **and** a single Stroke (either order), in addition to Fill-only, Stroke-only and one literal gradient route. Moving/aligning/distributing/duplicating such artwork preserves both paint nodes and their parameters while updating only the supported coordinate sources (generator `center`/position, Curve anchor positions, and literal gradient coordinates — see §3). Eligibility is shared by drag move, arrow-key move, multi-artwork movement, alignment, distribution and Duplicate in place. Unsupported graphs remain selection-only and show a reason.

### Non-goals

- No multi-paint stacking, effects/Boolean/Mask/Repeater/Join Quick Properties, no image-output Quick Properties, no font/layout text editing beyond the listed Text fields (full Text editing stays in Text/node editors).
- Quick Properties never becomes a second property owner; it projects existing parameters through `field()`.

### Tests

`artwork-quick-controls.test.js`, `artwork-quick-controls-dom.test.js`, `artwork-quick-controls.e2e.js`, `artwork-move-target.test.js`, `artwork-duplication*.test.js`, `artwork-duplication.e2e.js`, `artwork-alignment.test.js`.

---

## 2. Eyedropper tool (`I`) (PR #365)

Source: `desktop/src/eyedropper.js`, `desktop/src/main.js` (`pickEyedropper`, `eyedropperHitLayer`, canvas hint and tool activation).

- Activation: toolbar button or `I` (`TOOL_SHORTCUTS.i`) while not in a Pen draft (Pen draft ignores `i`/`m`/`l`). The rail reflects the active tool and the canvas shows the hint `Eyedropper · Click fill · Shift-click stroke`. The tool stays active until another tool is chosen; returning to Select restores other canvas handles (gradient handles are hidden while Eyedropper is active).
- Sampling: click a visible shape to sample its evaluated **solid Fill**; **Shift-click** samples its evaluated **solid Stroke**. Alpha is preserved. Status text: `Picked fill #RRGGBB` / `Picked stroke #RRGGBB`, and for alpha < 1 appends ` · NN%` (e.g. `Picked fill #336699 · 50%`).
- Target: requires exactly one selected artwork layer. The picked color is applied to that artwork's corresponding `Fill` or `Stroke` `color` parameter via one `set-parameter` command (one Undo), using the same route/target resolution as Quick Properties. Focus returns to the canvas stage after picking (success or failure).
- Explicit refusals (no mutation, History untouched, one-line reason): blank/unsupported hit, invisible/guide/hidden sample layer, image artwork, composite/joined group, gradient fill or non-solid fill, missing fill/stroke, gradient route target, missing target node/parameter, locked/bypassed node or parameter, shared-color binding, connected or expression-driven target color, unsupported artwork route. For a solid target whose source fill is gradient, the message tells the user to click a solid fill; Shift-click messaging points to the opposite channel.
- Pure functions: `sampleArtworkPaint` and `resolveEyedropperTarget` do not write, normalize or allocate document state.

### Non-goals

- No gradient sampling or gradient application, no image pixel sampling, no sampling from composite group children, no persistent eyedropper history, no color-slot creation.

### Tests

`eyedropper.test.js`, `eyedropper-dom.test.js`, `eyedropper.e2e.js`.

---

## 3. Gradient artwork move, align, distribute and duplicate (PR #366)

Source: `desktop/src/artwork-gradient.js`, `desktop/src/artwork-move-target.js`, `desktop/src/artwork-quick-controls.js`.

- One literal `Linear Gradient Fill` / `Radial Gradient Fill` / `Angular Gradient Fill` inside a single artwork route can participate in whole-artwork move, alignment, equal-gap distribution, multi-artwork movement and **Duplicate in place**.
- Gradient coordinates are absolute artboard values, so translation adds the same XY delta to the gradient as to the artwork:
  - Linear: `start` and `end`;
  - Radial: `center` (radius untouched);
  - Angular: `center` (angle, direction and colors untouched).
  - Colors, stops, radius, angle, direction and other settings stay untouched.
- Shape sources move through the existing artwork-move rules (generator `center`/position, Text/Curve position and anchors, Transform offset, Image position). The translation produces one Undo step and one Redo step for shape + gradient together; dragging the artwork interior moves both. SVG export and evaluated paint follow the authored coordinates.
- Quick Properties exposes Geometry, Gradient and Stroke sections for this route; gradient values edit in place through the same field contract (one Undo).
- Refusals (all paths, before mutation): locked/connected/expression-driven or non-finite/malformed gradient coordinates, multiple gradient fills, gradient route with shared/extra consumers, unsupported paint order, bypassed paint/Output, driven/locked Quick Properties route. Refused Quick Properties routes show the node to inspect.
- Duplicate in place uses the same artwork-move eligibility; duplicate copies shape and gradient settings at identical coordinates with fresh IDs, immediately above the source, as one Undo. Graph-card `Duplicate` remains a node operation and is separate.

### Non-goals

- No gradient stop/angle/radius editing by drag here (see §4), no multi-gradient artwork, no gradient strokes, no automatic conversion of driven gradients.

### Tests

`artwork-gradient-move.test.js`, `artwork-gradient-move.e2e.js`, `artwork-move-target.test.js`, `workflow` gradient cases in `linear-gradient*`/`radial-gradient*`/`angular-gradient*` suites.

---

## 4. Gradient canvas handles (PR #367)

Source: `desktop/src/gradient-handles.js`, `desktop/src/main.js` (`gradientHandleContext`, overlay rendering, drag handling).

### Resolution targets

Exactly one target resolves handles:

- One selected `Linear` / `Radial` / `Angular Gradient Fill` graph node; or
- One selected simple gradient artwork layer, resolved from `layer.output` through a literal paint chain of `Fill`/`Stroke`/gradient nodes (one gradient only; paint order `Gradient`, `Fill > Gradient`, `Gradient > Stroke`, `Fill > Gradient > Stroke`; route depth cap 16; max 2000 nodes; at most one gradient).

Unsupported routes (no gradient, multiple gradients, unsupported order, bypassed route/Output, non-gradient node, missing selection, invalid parameters) return a reason and show no overlay. Handles are hidden while the Eyedropper tool is active and restored on returning to Select.

### Handle geometry and drag rules

| Gradient | Handles / guides                                                                                                   | Drag rules                                                                                                                                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Linear   | `start` and `end` at authored Vector2 points; guide start->end                                                     | Dragged endpoint follows the pointer rounded to hundredths; `Shift` snaps the dragged endpoint direction to 15° steps around the opposite endpoint; `Alt` bypasses Shift snapping; dragging onto the opposite endpoint (zero length) is refused. |
| Radial   | `center` at center, `radius` at `[center.x + radius, center.y]`; guide center->radius point                        | Center clamps x/y to ±100000; radius equals distance from center, clamped to `1..100000`, rounded to hundredths.                                                                                                                                 |
| Angular  | `center` at center, `angle` knob at `center + direction * (56 / zoom)` (constant 56 screen px); guide center->knob | Center clamps x/y to ±100000; angle computed with `atan2(dy, dx)` in degrees (0° right, positive clockwise), rounded to hundredths; `Shift` snaps angle to 15° steps; `Alt` bypasses.                                                            |

- All three gradient nodes always expose handles for every authored parameter; when a parameter is locked, connected to a source, driven by an expression, or its layer/node is locked, the handle renders read-only with a reason and `dragGradientHandle` returns `null`.
- Values are rounded to hundredths and `-0` is normalized to `0`. Handle artwork scales inversely with canvas zoom (e.g. `scale(0.5)` at 200% zoom) with a 14-unit hit radius; guides never export.
- Dragging uses the existing parameter gesture contract: live preview updates canvas and Inspector/node fields before pointer release; release commits exactly one Undo; Escape/pointercancel/lost capture/blur restore the prior value; `Shift`/`Alt` state changes during a drag re-evaluate the preview.
- Both node selection and artwork selection sync the authored parameters in Quick Properties / node fields as applicable.

### Non-goals

- No handles for solid Fill/Stroke, gradient with extra shared route, multiple gradients, or non-gradients; no stop-list editing, no new gradient types, no gradient strokes.

### Tests

`gradient-handles.test.js`, `gradient-handles-dom.test.js`, `gradient-handles.e2e.js`, `angular-gradient*.test.js`, `linear-gradient.e2e.js`, `radial-gradient.e2e.js`.

---

## 5. Illustrator-style shortcuts and batch Lock/Hide/Group (PR #369)

Source: `desktop/src/illustrator-shortcuts.js`, `desktop/src/layer-folders.js`, `desktop/src/core.js` (`set-layers-state` / folder commands), `desktop/src/main.js` keyboard handler and header/Layers UI.

### Tool shortcuts (no modifier)

| Key      | Tool             |
| -------- | ---------------- |
| `A`      | Direct selection |
| `V`      | Select / move    |
| `P`      | Pen / Curve      |
| `I`      | Eyedropper       |
| `C`      | Circle           |
| `R`, `M` | Rectangle        |
| `L`      | Ellipse          |
| `T`      | Horizontal Text  |

- Existing Nect bindings are preserved (`R`/`C` creation remain, `M`/`L` added with Ellipse). Shortcuts are ignored while the Project Manager is active, while a modal/dialog/editor/IME composition handles input, with `Alt` held, and when `e.repeat` is true; Pen drafts ignore `i`/`m`/`l`.
- The left Tool Rail now lists 10 tools including Ellipse; see [workspace-drawers.md](workspace-drawers.md). Tool labels/titles: `Direct selection (A)`, `Select / move (V)`, `Pen / Curve (P)`, `Add Circle (C)`, `Add Rectangle (M / R)`, `Add Ellipse (L)`, `Add Polygon`, `Add Star`, `Horizontal Text (T)`, `Eyedropper (I)`.

### Command shortcuts (Ctrl/Cmd)

| Shortcut                    | Command                                    |
| --------------------------- | ------------------------------------------ |
| `Ctrl/Cmd+0` (Digit/Numpad) | Fit artboard (prevents browser zoom reset) |
| `Ctrl/Cmd+2`                | Lock selection                             |
| `Ctrl/Cmd+Alt+2`            | Unlock all layers                          |
| `Ctrl/Cmd+3`                | Hide selection                             |
| `Ctrl/Cmd+Alt+3`            | Show all layers                            |
| `Ctrl/Cmd+G`                | Group selection into a Folder              |
| `Ctrl/Cmd+Shift+G`          | Ungroup selected Folder                    |

- Existing shortcuts (Undo/Redo, Save/Save As, Open, New, Ctrl/Cmd+D duplicate, Ctrl/Cmd+1 actual size, Shift+1/2 view fit) are unchanged. Command shortcuts are skipped during active Pen drafts, canvas drags or wiring; `Alt+Shift`, extra modifier combinations and plain digits without Ctrl/Cmd return `null`.
- **Selection expansion:** `resolveSelectedLayerIds` expands selected artwork layer IDs and selected Folder IDs (to their descendant layers) in document paint order. If neither artwork nor folders are explicitly selected, the active fallback layer is used. Layers already in the target state are skipped (no-op produces no History).
- **Lock / Hide:** `planLockSelection` and `planHideSelection` set `locked: true` / `visible: false` for the expanded set and return status (`Locked N layer(s)`, `Hidden N layer(s)`, already/missing messages). `planUnlockAll` / `planShowAll` cover every locked/hidden layer (`Unlocked/Shown N layer(s)` or `No locked/hidden layers...`). Batches commit as one `set-layers-state` command with validation rollback and one Undo step.
- **Group / Ungroup:** `planGroupSelection` creates a Folder from selected layers and/or selected Folders using `createLayerFolder`; rejects missing selection, non-adjacent/unsupported groups and locked Folders with a reason. `planUngroupSelection` dissolves one Folder (selected Folder, or the unique owner Folder of selected layers); rejects multiple/mixed-parent selections and missing folders. Grouped, locked and hidden layers survive Save As/reload.
- Active UI state: shortcuts only act from the editor (not manager, not while composing or in dialogs); re-render preserves the resulting selection/state.

### Non-goals

- No Illustrator shortcut remapping UI, no new shortcut profile persistence, no group-of-groups semantics beyond existing `layer-folders.js` contract, no change to selection semantics for canvas multi-selection.

### Tests

`illustrator-shortcuts.test.js`, `illustrator-shortcuts-dom.test.js`, `illustrator-shortcuts.e2e.js`, `layer-folders` tests.

---

## 6. Stroke start/end arrowhead markers (PR #370)

Source: `desktop/src/stroke-markers.js`, `desktop/src/core.js` (validation, evaluation, serialization, SVG renderElement), `desktop/src/expand-stroke-geometry.js`, `desktop/src/main.js` (`strokeControls`).

- Stroke nodes accept optional fields `markerStart` and `markerEnd` with values `none` (default), `triangle`, `open`, `circle`, `square`, `diamond`, `bar`. Unknown values throw `Invalid stroke <start|end> marker` on validation/command dispatch. Undefined and `none` are treated the same and omitted from evaluated stroke style, keeping legacy JSON, evaluated paint and SVG markup byte-identical when unset.
- Controls appear as **Start marker** / **End marker** selects in the Stroke node body, Inspector and Quick Properties (Stroke section); each change is a validated command with one Undo/Redo, lock support and evaluation-cache refresh. Existing stroke presets remain single Undo steps when changed with markers.
- Rendering (`markerDefinitionMarkup` / `createStrokeMarkerContext`): deterministic SVG `<marker>` definitions in a local `<defs>`, `viewBox="0 0 10 10"`, `markerUnits="strokeWidth"`, `orient="auto-start-reverse"`, stroke color and alpha inherited from the Stroke paint (opacity formatted with the scene precision). Sizes: triangle/open `markerWidth/Height=4` with `refX=9, refY=5`; circle/square/diamond/bar `3.6` with `refX=5, refY=5`. IDs are deterministic per traversal, prefixed from the scene-local gradient ID, and allocated per marker kind/color/alpha so layers/views/contour groups never collide.
- Only **open contours** receive markers: closed contours never get markers and mixed paths mark only their open contours. Canvas, SVG and PNG share this SVG renderer.
- **Expand Stroke** explicitly rejects active markers (`markerStart`/`markerEnd` other than none) with a visible reason; accepting only when both are none/unset. The safe SVG importer continues to reject marker elements/attributes rather than importing them.
- Non-goals: no custom marker paths, no per-contour marker placement, no marker scaling controls beyond stroke width, no dashed-marker special casing, no SVG marker import, no new JSON schema version (fields are optional node data).

### Tests

`stroke-arrowheads.test.js`, `stroke-arrowheads-dom.test.js`, `stroke-arrowheads.e2e.js`, existing expand-stroke tests.

---

## 7. Rectangle Live Corners (PR #371)

Source: `desktop/src/rectangle-corners.js`, `desktop/src/core.js`, `desktop/src/artwork-quick-controls.js`, `desktop/src/main.js`.

### Model and geometry

- `Rectangle` gains one typed `Scalar` parameter `cornerRadius` with default `0` and valid authored range `0..100000`. Legacy documents that omit it resolve to `0`, keep byte-identical JSON/point IDs/SVG output, and keep the legacy 4-point rectangle path until edited; the value is clamped to `min(width, height) / 2` for geometry.
- Positive radius generates a deterministic 8-point contour: four quarter-circle cubics with control distance `k = 4 * (sqrt(2) - 1) / 3 * r`, point order bottom-left arc start/end, top-left, top-right, bottom-right (point IDs `<nodeId>:c0:p0..p7`, contour ID `<nodeId>:c0`). JSON save/reopen keeps geometry, SVG and point identities stable.
- Editing is available through Quick Properties (`Corner radius` under Geometry), the Rectangle node Inspector/parameter field, and canvas handles. Legacy `set-parameter` and drag gestures author `cornerRadius` as one Undo; Escape rolls back. `Corner Round` remains the separate path-based corner fillet node for generated/open paths.

### Canvas handles

- Resolve from one selected `Rectangle` node or one selected simple Rectangle artwork (literal paint chain of Fill/Stroke/any gradient; a route Transform is traced for refusal). `zoom` is screen px per artboard unit.
- Handle positions sit at each corner's arc midpoint, offset inward from the geometric corner by `effectiveRadius * (1 - 1 / sqrt(2))` on the diagonal.
- Screen-size rules: `min(width, height) * zoom >= 56px` → four handles (top-left, top-right, bottom-right, bottom-left); `28px <= size < 56px` → one representative top-left handle; `< 28px` → no handles (avoids colliding with object-resize handles). Hit radius is 14 handle-local units; handle group scales inversely with zoom (e.g. `scale(0.5)` at 200%), matching the existing object-resize handles.
- Dragging along the inward diagonal converts pointer movement to radius: `raw = effectiveRadius + inwardDelta / (2 - sqrt(2))`, rounded to hundredths, clamped `0..maxRadius`, with `-0` normalized. Live preview updates canvas, Quick Properties and Inspector; release commits one Undo; Escape/pointercancel/blur restores. Further movement continues from the preview value.
- Read-only guards: locked layer, locked Rectangle node, locked parameter, connected radius or expression-driven radius return read-only handles with reasons; handle rendering still shows the rounded shape. When a downstream Transform exists (from a node or along the artwork route), canvas live-corner handles are refused with `transform-route` (the result still reports rectangle center/size/radius for guidance) while Quick Properties/Inspector still edit the radius.
- Moving a rounded artwork through the whole-artwork Move capsule preserves `cornerRadius` and moves the handles with the shape. SVG and PNG agree for rounded and sharp rectangles (transparent background round-trip checked).

### Non-goals

- Single uniform radius only (no per-corner radii), no independent live-corner editing after a downstream Transform, no destructive conversion to path on edit, no new schema version.

### Tests

`rectangle-live-corners.test.js`, `rectangle-live-corners-dom.test.js`, `rectangle-live-corners.e2e.js`, `node-foundation-corner-round.test.js`, `artwork-quick-controls.test.js`.

---

## 8. Read-only canvas measurement overlay (PR #372)

Source: `desktop/src/measure-guides.js`, `desktop/src/main.js` (`measureOverlayAllowed`, hover/drag models, overlay painter, Alt key and dismissal handlers), `desktop/src/artboard-units.js`.

- The overlay is an `aria-hidden="true"`, pointer-events-none layer rendered inside `.canvas-stage` **outside** `.artboard`, so it never enters SVG/PNG export or the artboard DOM. It reads evaluated visible, non-guide artwork bounds and never mutates the document (no Undo/History, no dirty change); PNG/SVG exports remain byte-identical.
- Activation requires the **Select** tool and `measureOverlayAllowed`: no active canvas drag/wiring/Pen draft/character edit/text editor, not in Project Manager, not composing, document visible, no modal `dialog[open]`, no focused editing control. The pointer must be over the artboard (canvas areas outside the artboard are ignored, except the blank-artboard edge case below).
- **Alt-hover** (hold `Alt`/`Option`; hovering while held or pressing `Alt` with pointer already over artwork both work): hover a shape shows its size `W <n> <unit> × H <n> <unit>` above and position `X <n> <unit> · Y <n> <unit>` below with a target outline.
  - With an artwork selection, hovering a different artwork shows the **distance** between the selected union bounds and the hovered target: `X gap <n> <unit>` and/or `Y gap <n> <unit>` for separated axes (facing edge to edge; touching = 0), with guide lines and outlines; when the rectangles overlap in both axes it shows top-left offsets `ΔX` / `ΔY` instead of gaps.
  - With a selection, hovering blank artboard shows distances from the selection bounds to the artboard's left/right/top/bottom edges (`Left/Right/Top/Bottom <n> <unit>`).
- **Drag ΔX / ΔY:** during supported canvas drags (artwork, shape, point, remap, point-handles, path-unit, position-controller, character, Transform anchor, object-resize, corner-handle and gradient-handle) a chip reports live `ΔX <n> <unit> · ΔY <n> <unit>` in document units; it appears without Alt and is separate from snap-bypass Alt behavior.
- Units and formatting: document units are converted with the active artboard unit (`px`, `mm`, `cm`); values round to two decimals with exponent-string rounding (`1.005 -> 1.01`), `-0` normalizes to `0`; zoom does not alter document-unit values.
- Dismissal and suppression: releasing `Alt` clears hover; `Escape` while Alt is held suppresses hover until Alt release (and clears drag chip); pointer leaving the canvas/canvas-stage, window blur, document hidden, dialog opening, entering Project Manager or starting another gesture clears the overlay. Overlay suppresses during input/IME/editing-control focus. Alt snap bypass and existing Alt drags remain unchanged; the overlay does not intercept pointer events.
- Static guides/props: overlay paint uses `vector-effect="non-scaling-stroke"` lines, roles/IDs (`target`, `selected`, `gap-x`, `gap-y`, `offset-x`, `offset-y`, `size`, `position`, `edge-*`, `drag`) for deterministic DOM assertions.

### Non-goals

- No measurement guides added to document/guides model, no snapping to measured values, no persistent rulers, no editing, no export, no display while Pen/wiring/character/text editing or in modal dialogs.

### Tests

`measure-guides.test.js`, `measure-guides-dom.test.js`, `measure-guides.e2e.js`.

---

## Verification matrix

| Feature                      | PR   | Pure / unit                                              | Synthetic DOM                                          | Real Chrome E2E / parity                                            |
| ---------------------------- | ---- | -------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------- |
| Artwork Quick Properties     | #364 | `artwork-quick-controls.test.js`                         | `artwork-quick-controls-dom.test.js`                   | `artwork-quick-controls.e2e.js`                                     |
| Fill + Stroke move/duplicate | #364 | `artwork-move-target.test.js`, duplication tests         | `artwork-duplication-dom.test.js`                      | `artwork-duplication.e2e.js`                                        |
| Eyedropper                   | #365 | `eyedropper.test.js`                                     | `eyedropper-dom.test.js`                               | `eyedropper.e2e.js`                                                 |
| Gradient artwork move/edit   | #366 | `artwork-gradient-move.test.js`                          | `artwork-quick-controls-dom.test.js`                   | `artwork-gradient-move.e2e.js`                                      |
| Gradient canvas handles      | #367 | `gradient-handles.test.js`                               | `gradient-handles-dom.test.js`                         | `gradient-handles.e2e.js`                                           |
| Illustrator shortcuts/batch  | #369 | `illustrator-shortcuts.test.js`                          | `illustrator-shortcuts-dom.test.js`                    | `illustrator-shortcuts.e2e.js`                                      |
| Stroke arrowheads            | #370 | `stroke-arrowheads.test.js`                              | `stroke-arrowheads-dom.test.js`                        | `stroke-arrowheads.e2e.js`                                          |
| Rectangle Live Corners       | #371 | `rectangle-live-corners.test.js`                         | `rectangle-live-corners-dom.test.js`                   | `rectangle-live-corners.e2e.js`                                     |
| Measurement overlay          | #372 | `measure-guides.test.js`                                 | `measure-guides-dom.test.js`                           | `measure-guides.e2e.js`                                             |
| Workspace rail/drawers       | #360 | `workspace-panels.test.js`, `workspace-surfaces.test.js` | `workspace-assets-composition-dom.test.js`, escape DOM | `workspace-panels.e2e.js`, `workspace-stack.e2e.js`, tool placement |

Passing unit/DOM/browser tests establish the recorded slices; physical Windows IME/WebView2 and native GUI acceptance remain separate evidence boundaries.
