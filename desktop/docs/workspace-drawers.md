# Workspace drawers, peek rail and boundary chrome

_Last verified against `main` at `56608b18` (2026-12-21, PR #360; geometry from `workspace-panels.js`, `workspace-surfaces.js`, `boundary-controls.js`, `style.css`)._

This document is the single UI-shell contract for the Artboard overlay drawers, left Tool Rail, peek rail contour, boundary-bar shoulders and their non-goals. It extends the DEC-47 overlay-drawer principles (archived Notion decision, 2026-11-06) with the current implementation geometry. The Git repository is the specification SSOT; see [SPEC_INDEX.md](SPEC_INDEX.md).

Release policy: panels use **fixed positions**. Arrangement changes are development-time improvements, not a user-configurable Adobe-style docking feature. The controls below do not authorize a generic docking or movable-panel system.

The editor's job is artwork creation and graph editing; the Artboard and Node Graph remain the primary working surfaces. The left Tool Rail is permanent and never replaced by a drawer. Side drawers are secondary overlays bounded by the Artboard viewport, and the lower graph occupies the workspace width.

## DEC-47 provenance and current geometry determination

DEC-47 (2026-11-06, with the 2026-11-07 correction) established: (A) a permanent left Tool Rail; (B) Node Graph always full width and never an overlay target; (C) independent left/right Artboard overlay drawers that do not reflow or resize the Artboard when opened; (D) Inspector/Layers/Assets/Colors/Effects/Align as side drawers; (E) edge handle entry that peeks and gently emphasizes on hover/focus/proximity, never hover-only; (F) opening keeps the primary working area, closing restores identical geometry; (G) release panel placement is fixed, not free docking (existing open/close, tab and permitted resize contracts stay separate).

**Geometry determination record (2026-12-21):** the initial approved shape sketch had `viewBox="0 0 58 228"` with a single smooth S-curve (`M0 0 H10 C10 30 12 49 34 68 C51 83 51 145 34 160 C12 179 10 198 10 228 H0 Z`; straight edge inset x≈10, max bulge x≈51, transitions y≈30–83 / 145–198, central active y≈83–145, right side horizontal mirror). The current implementation has intentionally evolved to a parameterized **E-tab** family (`workspaceRailGeometry(height, count)`) with a fixed 6 px joining strip, a concave corner, short tangent, visible diagonal line and convex corner, a 78 px bar coordinate box and a height measured from the live Artboard viewport (fallback 228 px). The DEC-47 principles above remain in force; the numbers in this document are the current canonical geometry. No free docking, floatable pill or context-expanding edge controls were adopted.

### Left Tool Rail (permanent)

- Surface: `.canvas-wrap > .tools`, left column reserved by `.canvas-wrap { padding-left: 48px }` (44 px at `max-width: 1000px`), positioned over the workspace (`z-index: 3`). Current final rail card: `position: absolute; left: 5px; top: 12px; bottom: auto; width: 38px; max-height: calc(100% - 24px); padding: 5px 3px; gap: 4px; border: 1px solid #c2cfd6; border-right: 0; border-radius: 12px; background: #f5f8f9; box-shadow: 0 3px 9px #30495724, inset 0 1px #fff; overflow-y: auto; overscroll-behavior: contain`. Buttons are `flex: 0 0 33px`, radius 8 px, icon 20 px; active face `#d7e4eb` with `#8ca5b4` border. Pen and Text have a 6 px top offset; Text carries the corner variant marker (`::after` triangle).
- The rail's position is independent of drawer open/close (it is not the peek rail). It remains available in Viewers mode (`canvas-wrap[data-viewer-mode='viewers']` keeps `.tools`).
- **Current canonical tool set (10 tools; `main.js`):**

| #   | Tool id      | Label / title    | Shortcut  |
| --- | ------------ | ---------------- | --------- |
| 1   | `direct`     | Direct selection | `A`       |
| 2   | `select`     | Select / move    | `V`       |
| 3   | `pen`        | Pen / Curve      | `P`       |
| 4   | `Circle`     | Add Circle       | `C`       |
| 5   | `Rectangle`  | Add Rectangle    | `M` / `R` |
| 6   | `Ellipse`    | Add Ellipse      | `L`       |
| 7   | `Polygon`    | Add Polygon      | —         |
| 8   | `Star`       | Add Star         | —         |
| 9   | `Text`       | Horizontal Text  | `T`       |
| 10  | `eyedropper` | Eyedropper       | `I`       |

This current set (pointer tools plus generator one-shots and Eyedropper) is the canonical tool set; the older REQ-210 leaf's Create-separation sketch is historical context, not the current rail. See [canvas-tools.md](canvas-tools.md) for tool behaviors and shortcut guards.

## Drawer ownership and interaction

`workspace-panels.js` owns only drawer selection, focus, portal geometry and view preferences. Its static declaration list in `workspace-surfaces.js` (`WORKSPACE_SURFACES`, frozen) binds existing owners:

| Side  | Surface id  | Binding / owner                                                            |
| ----- | ----------- | -------------------------------------------------------------------------- |
| Left  | `assets`    | Portal adapter; singleton under `document.body` aligned to the drawer slot |
| Left  | `colors`    | Shared Colors controller-owned view mounted after the Assets slot          |
| Left  | `effects`   | Selector `.effects-panel`                                                  |
| Right | `layers`    | Selector `.layers`; keeps Artboard settings                                |
| Right | `align`     | Selector `.alignment-panel`; syncs toolbar Align pressed state             |
| Right | `inspector` | Selector `.inspector`; optional `toolsShelf: 'Inspector'` trial            |

- `resolveWorkspaceSurfaces()` validates every declaration and adapter `fixedSide` (mismatch or unknown adapter throws). This is a fixed-placement validator, not a general profile system.
- **One side is active at a time** (cross-side exclusivity): `select()` clears the opposite side before opening the chosen pane. Saved preferences that contain both sides keep only `lastSide`. Left and right drawers are never simultaneously open.
- The three right rail buttons are **independent single-panel toggles**: pressing a button opens only its own panel, pressing it again closes it, pressing another button switches to that panel. Layers and Inspector are not co-visible and have no vertical split, splitter handle or split-ratio preference; retired split ratios in older preferences are ignored. Alignment still works with the toolbar Align control through the same right-side selection.
- The **Tools above Inspector** preference (`toolsAbovePanel`, button `Tools ↑` in the Inspector header) is an explicit arrangement trial: while Inspector is the single open right panel, the existing creation `.tools` DOM moves to the top of Inspector as a sticky horizontally scrollable strip (`.workspace-tools-shelf`, 33 px buttons); closing Inspector, selecting Alignment/Layers or leaving returns it to the left rail. Same commands, same DOM, no document/History entry, keyboard focus and horizontal scrolling preserved. It is not general docking or pinning.
- The document and Session own artwork, selection targets, commands, validation, preview and history. Moving/showing/hiding a panel is not an edit. An Asset drag retains the library's live DOM and original Session capture while briefly retreating the left overlay (`setRetreat`): the canvas transform does not change, and a successful placement uses its existing command and one Undo; cancellation or stale results do not commit.
- Preferences use the view-only key `nect.workspace-drawers.v1` and store only `{ left, right, lastSide, toolsAbovePanel? }`; they never serialize focus, transient drag or authored document state. Invalid/corrupt/older preferences are ignored without blocking editing.
- Closed panels are `hidden` + `inert` (no interactive hit surfaces). Native modal dialogs and focused editors own Escape; an editor can cancel its interaction without closing drawers, and IME composition is protected. From a non-editing surface Escape dismisses the appropriate transient panel/drawer. While composing in a right-drawer input, rail/viewer/transient panel transitions and `Tab` focus escape are blocked; implicit commit/cancel never happens.
- In Viewers mode the left Assets/Colors overlay and its left rail are temporarily hidden/inert, while the right editing panel and right rail remain available for viewer assignment; returning to Artwork restores the retained left panel if no other drawer replaced it.

### Drawer geometry (measured from the live Artboard viewport)

`refresh()` measures `viewerMode ? .node-viewers : .canvas-stage` inside `.canvas-wrap` and writes CSS custom properties; all drawers and rails receive the same inline `top`/`height` band:

| Quantity                          | Current canonical rule                                                                                                                                                                                                                                                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--stage-left` / `--stage-width`  | `stage.offsetLeft`, `stage.clientWidth`                                                                                                                                                                                                                                                                                                    |
| `--stage-right`                   | `max(0, wrap.clientWidth - stage.offsetLeft - stage.clientWidth)`                                                                                                                                                                                                                                                                          |
| Drawer top (`--drawer-top`)       | In Artwork mode `max(stage.offsetTop, canvasToolbar.bottom - wrap.top + 8)`; in Viewers mode `stage.offsetTop` (no toolbar)                                                                                                                                                                                                                |
| Drawer height (`--drawer-height`) | `max(0, stage.offsetTop + stage.clientHeight - top)`                                                                                                                                                                                                                                                                                       |
| `--drawer-width`                  | `min(320px, max(0px, calc(var(--stage-width, 100%) - 156px)))`; applies to **all** panels including Inspector (older 340/398/480/538 px declarations are superseded)                                                                                                                                                                       |
| Left drawer box                   | `left: var(--stage-left, 48px); right: auto; padding: 0; width: var(--drawer-width)`; visual face `::before` inset `0 6px 0 0` (returns 6 px under the joining strip)                                                                                                                                                                      |
| Right drawer box                  | `right: var(--stage-right, 0px); padding: 0 0 var(--boundary-toolbar-height, 32px) 0; width: var(--drawer-width)`; visual face `::before` inset `0 0 0 6px`                                                                                                                                                                                |
| Closed rail position              | Left `left: calc(var(--stage-left) - 6px)`; right `right: calc(var(--stage-right) - 6px)`                                                                                                                                                                                                                                                  |
| Open rail position                | Left `left: calc(var(--stage-left) + var(--drawer-width) - 6px)`; right `right: calc(var(--stage-right) + var(--drawer-width) - 6px)` (the rail follows the open panel to its inner edge)                                                                                                                                                  |
| Boundary-bar reserve              | The open right drawer reserves the lower Artboard boundary bar inside its own box (`padding-bottom: 32px`), so its scrollport ends above the bar and the bar never intercepts the panel's bottom-right controls                                                                                                                            |
| Layering / motion                 | Drawer `z-index: 12`, rail `13`, docked Assets `14`, boundary toolbars `25`; drawers overlay only the Artboard viewport above the splitter. Drawer face animates opacity/display 200 ms ease-out and `translateX(±12px)` where `transition-behavior: allow-discrete` is supported; suppressed during drag retreat/viewer or reduced motion |
| Short splits                      | `.canvas-wrap { min-height: 320px }` keeps edge controls usable while preserving the graph below; rail scrolls vertically, drawer content scrolls internally                                                                                                                                                                               |

Because drawer and rail boxes are absolutely positioned inside `.canvas-wrap` with measured stage values, opening/closing/switching never changes the Artboard, Node Graph or splitter layout, and closing returns to identical geometry (DEC-47 C/F).

## Peek rail contour and state contract

`workspaceRailGeometry(height, count)` (called with the measured overlay height and the number of buttons on that side) generates the current E-tab contour:

- Height: `h = height > 0 ? height : 228`; button count `n = count === 3 ? 3 : 2` (current sides have 3 each: left Assets/Colors/Effects, right Layers/Align/Inspector).
- Button center spacing: `first = h / 2 - (n - 1) * 16`, `last = h / 2 + (n - 1) * 16` → 3 buttons at `h/2 - 32`, `h/2`, `h/2 + 32` (30 px button + 2 px gap); 2-button sides would be `h/2 ± 16`.
- Shoulder: `shoulder = min(35.56, max(0, first))`, `factor = shoulder / 35.56`.
- Coordinate mapping: `x(value) = 6 + value / 0.82`, `y(value) = round(value, 3)`.
- Path family: starts at the 6 px strip (`M6 0`), runs to `first - shoulder`, a concave cubic corner `C 6,(first-27f) x(3.95),(first-23.06f) x(10.87),(first-20.1f)`, a **visible diagonal straight** `L x(15.48),(first-18.13f)`, a convex cubic corner `C x(24.7),(first-14.18f) x(33.6),(first-10.3f) x(33.6),first`, vertical plateau `V last`, mirrored lower corner/tangent/plateau back to `V h`. The fill path is `edge + H6 Z`, joining the edge to the fixed `rect x=0 width=6` strip in the same surface.
- Rendered values: bar box `width: 78px`, `gap: 2px`, SVG `viewBox="0 0 78 <h>"`, `preserveAspectRatio="none"`, `width: 100%`, `height: 100%` (intrinsic path height is the measured band, not fixed at 228). The shared coordinate family is `6` strip, bulge max `x(33.6) ≈ 46.976` (expanded), diagonal end `x(15.48) ≈ 24.878`, outer shoulder limit `35.56`. Idle paint scale `0.82` around `transform-origin: 6px 50%` pulls the bulge to `33.6` px from the origin (≈33.6 px into the Artboard); active scale `1` reaches ≈40.98 px into the Artboard. Button positions and hit targets never move.
- Mirroring: the right rail mirrors the whole SVG with `scaleX(-1)`; the left rail does not mirror. The 6 px strip sits 6 px outside the Artboard edge on both sides and the bulge extends inward into the Artboard.
- Buttons: final hit target `30 × 30 px` rectangular (`flex: 0 0 30px; width: 30px; min-height: 30px`), with a 6 px margin from the bar's outer edge (`left` rail `margin-left: 6px`; right rail `margin-right: 6px`), which places the hit target flush against the Artboard edge on both sides; 2 px gap between buttons, 18 × 18 px icon. Paint is a `::before` circle inset 2 px (26 px diameter) with a restrained border/shadow; the hit target stays rectangular. Closed rails expose a hover/focus name label (`::after content: attr(data-panel-label)`) with `pointer-events: none`; the bar itself is `pointer-events: none` and only buttons receive pointer events.
- Trigger table:

| Condition                    | Selector / state                                                | Painted contour / behaviour                                                                                                                                                            |
| ---------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Idle                         | default                                                         | `scaleX(0.82)`; transition `transform 200ms ease-out 300ms`                                                                                                                            |
| Pointer proximity            | `data-near="true"` set by `schedulePeek()`                      | Pointer (mouse/pen) inside `bar.left - 24 .. bar.right + 24` and `                                                                                                                     | y - center | <= min(height/2, 114) + 24`; expands to `scaleX(1)`, `100ms ease-out`; pause while pointer down; touch clears near; cleared on viewport exit/window blur |
| Hover                        | `@media (hover: hover) .workspace-panel-bar:hover`              | Expands to `scaleX(1)`, `100ms ease-out`; hover alone never opens a panel                                                                                                              |
| Keyboard focus / open / drag | `:focus-within`, `[data-open="true"]`, `[data-dragging="true"]` | Expands to `scaleX(1)`, `100ms ease-out`; `data-open` is true while that side's panel is selected (left false in Viewers); `data-dragging` while pointer drag ≥ 4 px or Assets retreat |
| Reduced motion               | `prefers-reduced-motion: reduce`                                | Transition duration `0s` on contour, buttons and drawers; state still changes immediately; focus/state remains visible                                                                 |
| Forced colors                | `forced-colors: active`                                         | Button face uses `ButtonText` border, `3px double` for pressed, focus outline `Highlight`                                                                                              |
| Activation                   | click / tap / keyboard Enter/Space                              | `select()` opens the single panel, focuses it (search/panel/tabindex -1) and saves preference; never hover-only                                                                        |
| Non-goal state               | —                                                               | Touch proximity peek is not used; touch/click remains the access path                                                                                                                  |

## Boundary-bar shoulders (separate component)

`boundary-controls.js` overlays the graph and canvas toolbars as boundary chrome. They are a **different component** from the peek rail, although both use an edge-integrated shoulder silhouette family:

| Property    | Contract                                                                                                                                                                                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role        | Decorative shoulder joining each 32 px boundary control strip to the viewport edge; collapses low-frequency toolbar controls into `Graph ▾` / `Artboard ▾` disclosures without resizing viewports or moving the camera                                                                                                                      |
| SVG         | Created in both `.graph-toolbar` and `.canvas-toolbar`: `viewBox="0 0 48 32"`, `aria-hidden="true"`, class `boundary-shoulder`; face path `M0 0 H48 C41 0 37 2 32 6 L19 24 C14 29 9 32 0 32 Z`, edge path the same without `Z`; CSS `width: 48px; height: var(--boundary-toolbar-height, 32px)`                                             |
| Orientation | Graph toolbar shoulder sits at `top: 0; right: 0` in its default orientation. Canvas toolbar shoulder sits at `top: 0; left: 0` and is mirrored with `transform: scale(-1, -1)`. Face fill `--boundary-chrome-surface` (`#f8fafb`), 1 px stroke `--boundary-chrome-line` (`#bdcbd3`), soft drop shadow                                      |
| Separation  | Boundary shoulder = 48 × 32 toolbar-to-viewport junction. Peek rail = 78 × measured height `workspaceRailGeometry()` E-tab bulge with 6 px joining strip. They do not share hit targets or geometry; neither moves the Artboard camera or graph layout when used                                                                            |
| Interaction | `pointer-events: none` on the shoulder SVG; boundary toggles are real 30 px-min buttons. Escape closes the active disclosure in order (group controls, preset popover, graph extras, canvas extras), skips when a dialog/input/IME/guides panel owns the key, and returns focus to the toggle. Viewers mode hides/inerts the canvas toolbar |

## Non-goals (explicit prohibitions)

1. **Hover-only navigation/access.** Essential panel/tool access must remain click/tap/keyboard reachable; hover/proximity may only emphasize the existing contour and label state. No delayed hover disclosure that holds the only path to a function.
2. **Satellite or context-expanding edge controls.** Controls must not fan out, fly out, shift or add/remove hit targets from the edge on hover/focus/click. Context operations belong inside the opened panel (e.g. Tools above Inspector, Align panel, Text variant menu) or existing surfaces; edge targets stay spatially stable.
3. **Independent floating pill/capsule toolbar.** Peek rails and drawer faces stay attached to the Artboard edge as one continuous silhouette; no detached card, floating capsule or drop-shadowed pill.
4. **1 button = 1 function/panel.** Each rail button toggles exactly one declared panel; no combined/split buttons, no Layers+Inspector co-visibility, no splitter handle or split-ratio preference, no hidden secondary action on the same button.
5. **Free docking / movable panels at release.** Placement is fixed; development Layout Profiles are not a user-facing docking system, and the optional Tools ↑ trial is not pinning/docking.
6. **Replacing the left Tool Rail with a peek drawer** or hiding it behind hover; the left rail remains a permanent first-class surface.
7. **Reflowing/resizing the Artboard or covering the Node Graph with drawers.** Drawers overlay only the Artboard viewport and never change stage/node-graph geometry; closing restores identical geometry.

## Design and evidence

The accepted edge silhouette is a functional navigation cue, not a generic icon rail; stable hit areas and visible states fit inside it. Cool neutral surfaces, restrained focus/selection accents, dense but readable controls and persistent spatial orientation support the creative workflow. Familiar desktop shortcuts and existing semantic commands take priority over decorative motion. Narrow windows constrain secondary overlays rather than changing the Artboard/graph layout; reduced motion does not remove state feedback.

Verify both fit and manual canvas transforms, unchanged graph geometry, exclusive side switching, single right-panel toggles and dismissal, boundary-bar clearance for each open right panel, native asset drag/cancel and stale requests, focus/IME and modal Escape, and same-condition rendered states. A passing browser test is not Windows native GUI or commercial-font acceptance. See [workspace-surface-adapters.md](workspace-surface-adapters.md) for adapter/portal ownership and physical IME boundaries.

Interface typography is centralized in `--ui-font-family` and UI weight-role tokens. These style controls and labels only; changing the stack does not edit artwork Text, font sources, project serialization or history. The selected UI face is IBM Plex Sans JP Light (300), with Regular (400) for small functional labels, using the original complete hinted WOFF2 files. The fallback stack remains available. No user font file or new font-selection feature is included in this trial.

The bundled files and unchanged SIL OFL 1.1 notice come from [IBM/plex](https://github.com/IBM/plex) commit `71f558992315a12ca1f06a2215d57962a1992162`, under `packages/plex-sans-jp/fonts/complete/woff2/hinted/` and `packages/plex-sans-jp/LICENSE.txt`. Light SHA-256: `4d40f9921e3467d01acf4d356b19754b1a80c65e24841dc79644134233f6002d`; Regular SHA-256: `ec27e9b75cd90a6f7abe96ede49d00b151eb5b1c2c886bfe9b4fc845f40be1ff`. Browser loading and rendered glyph quality remain separate verification steps.

Verification notes: the full Node test command uses bounded concurrency because Windows CI once encountered allocation failures under default concurrency (runs `41153528942`, `41156675209` and `41159239890`); `npm test` stays serial (`--test-concurrency=1`), CI's Windows frontend lane uses `test:ci:windows` (concurrency 2), and a subsequent full run is required as evidence. Relevant focused suites: `desktop/tests/workspace-panels.test.js`, `workspace-surfaces.test.js`, `workspace-assets-composition-dom.test.js`, `workspace-shared-colors-view-dom.test.js`, `workspace-escape-dom.test.js`, `workspace-panels.e2e.js`, `workspace-stack.e2e.js`, `workspace-tools-placement.e2e.js`, `workspace-assets-ime.e2e.js`, `workspace-colors-ime.e2e.js`, `view-navigation.e2e.js`. Synthetic DOM and Chrome runs do not establish physical Windows IME/WebView2 acceptance.
