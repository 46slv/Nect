# Nect architecture baseline v0.1

Status: implementation boundary contract. **The Git repository `46slv/Nect` is the specification SSOT** for Nect's product specification, design decisions and implementation contracts (2026-12-21 owner decision); Notion pages are a read-only historical archive from that date. Standard entry: **`START_HERE.md` → `CURRENT_GOAL.md` → `desktop/docs/SPEC_INDEX.md`**. Future contracts below do not imply implemented capabilities. CURRENT_GOAL.md selects work; `desktop/docs/SPEC_INDEX.md` indexes the active Desktop contracts.

**Specification operating rules:** (1) large PRs (new product surface, distribution/update mechanism, new tool, other behavior change) update the matching `desktop/docs/` contract section and `CURRENT_GOAL.md` in the same PR (or an immediate follow-up) with requirement linkage stated; (2) audit-critical shapes, dimensions, tool sets, limits and prohibitions live as explicit contracts/tables in the owning document, not only in code comments — code/tests are evidence, the doc is the contract; (3) `desktop/docs/product-spec.md` is a frozen 2026-10-16 historical snapshot and must not be used as the current entry; use `desktop/docs/SPEC_INDEX.md` and active contracts.

## Production vs legacy

Production Nect is **`desktop/`** (Tauri 2 + WebView2, Vite frontend, DOM-free JS editing Session in `desktop/src/`, Rust filesystem bindings in `desktop/src-tauri/`). The C++/Qt core/desktop (`include/`, `src/`, `schemas/native-*.json`, `docs/model-v0.md`, `docs/first-usable.md` and the M0 baseline below) is **preserved legacy** with distinct formats and commands; it is not the Production Desktop implementation and does not define Desktop behavior unless a current Desktop contract adopts it explicitly.

## Owners

### Production Desktop lane (2026-10-16)

The 2026-10-18 Windows font adapters additionally own bounded read-only OS font
discovery and glyph-outline preparation. They return geometry and face metadata,
never font bytes or authored document changes. The JS Session validates and
adopts snapshots; pure evaluation/export never calls Windows. See
`desktop/docs/windows-text-shaping.md` for schema 28/29 and unsupported layouts.

The separate Desktop Mission lives under `desktop/`, with its adopted Brief in this worktree's CURRENT_GOAL.md. It uses Tauri/WebView2 and the imported Nect-SVG typed graph. Its common editing Session is JavaScript, independent of the DOM; Rust owns filesystem bindings and staged writes only. Supported GUI/headless/API adapters must share that Session's commands and history. Legacy C++/Qt and native formats remain preserved, separate implementations; no format/command equivalence is claimed. The imported callback History and UI direct edits are an explicit migration obligation, not a completed command architecture. DocumentLifecycle coordinates file lifetime and is not itself the editing Session.

For migrated Text editing, CommandSession also owns temporary text drafts, stable character reconciliation and bounded native-input Undo snapshots. The UI captures observed text/selection/composition intent and renders provisional input; it cannot install authored character maps. Text/font commits validate private candidates and share the Session History. See `desktop/docs/nect-integration.md` for the remaining direct-edit migration debt.

Desktop numeric inputs resolve through `desktop/src/numeric-control-registry.js`
(injected state callbacks, no `main.js` import): descriptors own parsing,
formatting, pointer scrubbing, Enter/Escape restoration and change-handler
commits while the existing Session/history owners keep validation and Undo
authority. Graph layout, numeric/Text scrubs and Canvas gestures use one exclusive Session-private gesture candidate. Fixed stable targets and an independent preview revision protect updates; detached previews are output-only display projections. Committed snapshots/History remain unchanged until one validated commit, and cancellation discards the draft without restoring over newer authored state. Pen shares that slot and separates pressed-point rollback from whole-path cancellation. GUI retains pointer/snap/view/selection state. SVG adapters lower XML to portable syntax data; the DOM-free Session validates the supported subset and generates the authored graph and identities. The UI reads frozen History states for selection identity, while public debug reads/evaluation use detached snapshots. Authored mutation stays inside typed Session commands.

`desktop/src/interaction-lifecycle.js` is the single injected owner for global
pointer, drag/wiring/Pen-draft, pointer-capture, composing and scheduled-render
state. It imports only pure helpers (`pointer-capture.js`), never `main.js`, and
receives `doc`, `win`, `notify`, `render`, `getState`, `setState` and host hooks
from the entry point. It tracks best-effort pointer capture with safe
cancellation on capture failure, releases state on `pointerup`/`pointercancel`
pointer-id mismatch, `lostpointercapture`, window `blur` and hidden
`visibilitychange`, protects scheduled renders behind `pointerActive` and a
focused numeric draft, and exposes composition owner APIs
(`beginComposition`/`endComposition`/`resetCompositionAfterBlur`/
`isTextComposing`/`isNumericComposing`/`anyComposing`) so text, numeric and
module-local IME latches cannot outlive focus. `desktop/scripts/check-import-cycles.mjs`
statically walks the `desktop/src` ES import graph and rejects new cycles; the
remaining frozen entries are legacy `core.js` session-command cycles scheduled
for removal by the extraction PRs.

`desktop/src/canvas-overlays.js`, `desktop/src/graph-render.js`,
`desktop/src/inspector-fields.js` and `desktop/src/inspector-markup.js` are
read-only render/markup modules extracted from `main.js`. They never import
`main.js`: live UI state is injected through one `ctx` object whose mutable
entries are accessors backed by `main.js` bindings, while pure existing helpers
are imported directly from their owning modules. `canvas-overlays.js` owns
guides/grid/layout-grid, selection, handle, character, measure and canvas-text
overlay markup; `graph-render.js` owns wires, graph bounds/overview geometry,
auto-pan and pan-joystick mounting; `inspector-fields.js` owns primitive,
point-panel, remap and arrangement field markup and imports
`numeric-control-registry.js` schema helpers directly;
`inspector-markup.js` depends one-way on `inspector-fields.js` and owns node
controls, `nodeHTML`, `inspectorMarkup`, quick-property and shared panel
markup. Event registration, document/history mutation and command dispatch
stay in `main.js`. `node desktop/scripts/check-import-cycles.mjs` must report
no new cycles after changes to these modules.

`desktop/src/composition-ui.js`, `desktop/src/project-flows.js` and
`desktop/src/shortcut-router.js` are flow modules extracted from `main.js`.
They never import `main.js`: live state and host callbacks are injected through
`ctx` accessors, and pure helpers/constants are imported one-way from their
owning modules. `composition-ui.js` owns composition tabs/view state, add,
switch, rename/delete dialogs, deletion-authority history checks and project
composition import; `project-flows.js` owns the Project Manager bridge,
New/Open/Save/Save As, project import startup, recovery restore and the
protected close guard, using the existing `project-manager.js`,
`new-project-dialog.js`, `project-library-client.js` and recovery APIs through
injection; `shortcut-router.js` owns the global and localized keydown/keyup
handlers with their original capture/bubble registration slots and
`stopImmediatePropagation` priority order (active drag cancel, point-spacing,
point-delta, numeric expression, rename, gesture and Escape routing,
Delete/Backspace, Space pan, Undo/Redo, Save/Open/New, Copy/Paste/Duplicate,
Fit/Zoom, tool and Illustrator shortcuts). `main.js` keeps event listener
wiring, the `app` click/change/input dispatch, selection/history bindings and
`window.nect`; `node desktop/scripts/check-import-cycles.mjs` must report no new
cycles after changes to these modules.

The baseline owners below continue to describe the legacy implementation.

| Owner                  | Responsibility                                                                                         | Must not own                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `nect_core`            | Authored document, identity/hierarchy, property addressing, evaluation, atomic commands, undo/revision | UI state, file paths, MCP transport, proprietary codec internals |
| `nect_io`              | Native JSON contract, SVG lowering, local argument/result conversion, persistence IO                   | Independent editing state or duplicate mutation rules            |
| Desktop client (M1)    | Qt selection, hit-testing, Inspector, gestures, viewport/workspace state                               | Canonical geometry/expressions stored in widgets                 |
| Protocol/host adapters | MCP, Resolve/OFX, external codecs                                                                      | A second scripting/editing engine                                |

These are logical owners, not mandatory services. Preserve the existing libraries until a real dependency or ownership problem justifies a split.

## Canonical flow

`authored Document -> pure evaluation -> derived values/geometry -> renderer/export`

`GUI/API/MCP command -> Session candidate -> validate/evaluate -> atomic commit -> revision/history`

Native authored state is the editing authority. Compatibility IR, render trees and caches are derived. Original imported bytes are immutable provenance, not another editable document. A background result does not automatically become authored geometry.

## Relationships and coordinate ownership

Composition owns root paint order and its coordinate plane. Its artboards are output rectangles, not object parents. Object children provide containment and default inherited transforms; Folder is the UI name for a Group, not an extra data model. Collection is a non-owning set; scalar Binding is a directed value dependency.

Native0.9 separates Structure (ownership/order/effect scope) from explicit Transform Parent (following). The effective parent is the explicit reference when present, otherwise the structural parent, otherwise Composition identity. Shared evaluation validates same-composition references, cycles and depth; it never applies both parent transforms. Template assignment, Collection membership and property dependencies remain distinct relationships.

Validate ownership and dependencies at the appropriate property/evaluation stage. A mask source can depend on the target's world transform while the target's render depends on the source mask: this is not automatically a cycle at the whole-object level. A real evaluation cycle is invalid. Do not validate each relation in isolation while missing a cycle across domains, or reject all cross-domain references conservatively as object cycles.

Changing Collection membership does not reparent source objects but can change operators consuming the Collection. Separate Compositions do not implicitly share one coordinate plane; cross-composition operations require explicit context/conversion.

## Grouping, parenting and pivots

**GroupContiguous** replaces ordered contiguous siblings in paint order by an identity Group and initializes its Anchor once from geometric bounds. Transform-parent attach/detach can preserve world coordinates through an explicit command. Bounded Ungroup removes neutral static containers with child affine/value preservation checks; unsafe compositing/dynamic/reference cases refuse. General structural keep-world reparenting is not implemented.

Future reparenting must distinguish coordinate preservation from appearance preservation. Parent-matrix inversion addresses coordinates only and fails for singular transforms. Masks, backdrop blend, isolation, effects and order can still change appearance. Reject or show a conversion plan when preservation is not possible; do not silently flatten.

An authored Anchor is distinct from derived bounds center. Shared Session creation initializes it at the current local geometry center; it stays fixed through later content changes and supports explicit edits/recentering. Text creation without Windows DirectWrite retains a neutral or explicitly authored Anchor instead, so authored Text remains portable; geometry-dependent measurement and recentering still report the unavailable capability. The six affine Scalars remain the canonical transform, so editing Anchor alone preserves placement. Derived Position and one-shot rotation/scale commands solve that matrix about Anchor; they do not persist a second authoritative TRS state. See docs/model-v0.md for driven-field and singular-transform refusal boundaries.

## One live Session per open document

The desktop owns its document's live Session; API/MCP forward to that Session. Headless execution is a separate explicit lane. Different documents may have different Sessions; no global singleton is implied.

The Desktop project owner may carry a private graph Copy snapshot between its
active Composition Sessions using an opaque owner token. This is transient
same-project editing state, not an OS clipboard or persisted authored data.
Only self-contained payloads cross Composition boundaries; ordinary reference,
asset, candidate-validation and freshness guards still apply. Views and adapters
do not maintain a second clipboard or transfer raw Session payloads.

Live requests identify document/session and expected revision so an old request cannot edit a different document after open/restart. M0 JSON-lines is not a formal MCP adapter. GUI, API and MCP must share commands and failure semantics, not maintain synchronized document copies.

## Semantic automation

Expose real create/edit/link/reorder/save/reopen/undo/evaluate/render/export operations with stable IDs and observable results. Seeded scenarios are clients of those operations, not a second model inside a test harness. Report unsupported capabilities instead of silently substituting mouse automation.

Machine tests can cover structure, persistence, deterministic behavior and many regressions. Displayed-frame timing and interaction behavior require the corresponding viewport/GUI path; headless command timing alone is not GUI evidence. Human judgement is useful for comfort/artistic preference but need not perform every correctness check.

## Presentation and input drafts

- Document: authored objects, parameters/references and authoring definitions such as guides.
- Evaluation: replaceable resolved geometry/images and caches.
- View/session UI: selection, active editor, zoom, panels, overlays and input drafts.

Moving a panel or replacing a dial with fields must not require a document migration. Persist workspace preferences separately. Overlay outlines, hovered controls and temporary previews are not exportable artwork.

Property metadata belongs near the existing property owner. Inspector, API discovery and validation consume it rather than growing independent property tables. Shared basic controls and bespoke controls both use the same commands; no universal UI/plugin framework is required in advance.

### Parameter Surface Contract

A reusable parameter separates six concerns: value meaning and hard validity; authored/effective state; input/edit policy; one-or-more presentations; typed source/target dataflow; and the existing value/transaction authority. `desktop/src/parameter-surface.js` is a non-persisted descriptor/projection seam for those concerns. It never owns a document value, graph edge, validator or Undo stack.

Every peer presentation renders from the same binding or Session-preview snapshot. NumericField, Slider, AngleDial, Canvas handle and readout do not synchronize by dispatching synthetic UI events to one another. Display transforms may differ from authored values: a multi-turn `720°` Base may project to a `0°` dial indicator without rewriting the Base. UI-only presentation changes do not change the native document schema.

Ordinary extension follows `domain definition -> descriptor/binding -> shared behavior -> presentation`. Adding a parameter should not add a global pointer/change branch when an accepted binding family exists; adding a presentation should not modify domain/Session state. A compatible behavior change belongs in one semantic owner, while hard validity, typed connections and commit/history remain in their existing owners. Create a new family only from real repeated callers or protected invariants; do not grow a speculative global registry or caller-specific universal component. The product-specific protocol and acceptance matrix are in `desktop/docs/parameter-control-seam.md`.

The accepted field UI supports literals, references and expression text, expanding for multiline input. Parse into typed edit intent before mutation: absolute assignment, one-shot relative adjustment, binding or committed expression. Exact syntax is not yet frozen. A negative literal must remain distinguishable from subtraction. Relative batch edits use a start snapshot once; they must not become self-referential expressions.

Incomplete text/IME composition stays a draft. Type/unit/cycle/evaluation errors must not replace authored data with zero or silently remove a binding. A visible last-valid preview is not proof that the new expression is valid. Expression text is not a general shell or filesystem/network capability.

During source picking, target property IDs remain frozen independently of the viewed source. Search resolves readable names to stable references and exposes type/unit/space. Multi-target link/edit commits are atomic and undoable; incompatible targets are reported. Named/global Color links use the same dependency ownership; equal values do not create implicit links.

## Continuous gestures and background evaluation

Session may expose the derived property values produced by its last successful gesture validation to Canvas. They belong to that exact preview snapshot, are read-only, and are discarded on an empty update, commit or cancel. Failed updates/failed history admission retain the last valid preview/value pair. Non-gesture projection still evaluates authored state normally; this does not add editing authority or skip validation.

Canvas edit notifications follow projection of the exact committed edit (or its last validated preview). Window may reuse a successful projection only during that synchronous notification, with Host session identity/revision guards. It still updates Inspector, structure, History and recovery. External edits, load, Undo, failed projection and reentrant revision/identity changes use a full refresh; this is not a persistent revision cache.

A completed drag/scrub is one undoable edit; cancellation restores its starting state. Use a Session-owned edit context or command grouping, not unmanaged widget geometry. Define queue/reject/rebase behavior for API edits arriving during a gesture; never silently overwrite concurrent work.

Start synchronously while sufficient. Add background work when a measured operation needs it: snapshot session/revision/parameters, support cancellation and discard stale results. Evaluation publishes matching derived output. A solver intentionally changing authored points proposes a command for Session commit.

Lower-quality display must not silently resample a committed random layout or change final/export inputs. Mark provisional results and select a known revision/quality for export.

## Interactive Canvas budget

M1 target: at least 30 fps equivalent, p95 frame interval <=33.3 ms on a recorded reference machine and warm fixture for pan/zoom/point-handle drag/basic transforms. Lightweight scenes target 60 fps.

Record viewport/DPI, scene/revision, measurement boundary, p50/p95 and over-budget frames plus relevant command/evaluation times. Average FPS does not hide stalls. Instrumentation must not dominate the hot path. Add the smallest measured optimization rather than prebuilding a broad worker/cache framework.

## Geometry sources and authored direct corrections

A parametric primitive owns generator parameters and evaluates to path geometry. For arbitrary point/handle edits the selected default is a **visible downstream Point Edit / Path Deform**, automatically added or reused while retaining the generator. Radius controls still edit Radius; arbitrary path controls edit explicit corrections. Disabling the correction restores the generated result.

Represent source plus correction, not competing full authoritative anchor lists. Define source-element identity, correction space/units and version behavior for the implemented generator. Stable-topology radius edits need not require topology inference. A Star count change can invalidate mappings; report unresolved edits rather than applying them to different indices.

Convert to Path remains optional and explicit. Inspect generator-only references before conversion; preserve, remap or freeze according to a visible conversion plan. Keeping the object ID alone is insufficient.

Shape-local processing is ordered, with multiple paint operations. For AE counterparts preserve AE group/path/paint/repeat behavior; do not mistake the displayed stack for a generic sequential pixel-filter pipeline. Invalid domain/order combinations fail explicitly.

Minimum operator definition: stable type ID, persisted behavior version, accepted input/output domain, ordinary property parameters and evaluation without document mutation. Instances have stable identity and a declared enabled/bypass contract. Canvas handles are presentation, not separate evaluation. Introduce stateful/time-dependent contracts when actual operators require them.

Stacks and graphs share definitions only where equivalent; do not maintain two mutable copies. Only representable linear subgraphs need a stack view. PointSet/Field domains enter with actual callers, not empty scaffolding. Generated identity and source lineage differ from index; seed alone does not solve topology or cross-version reproducibility.

## Masks and Group processing

Normal visibility is independent of evaluation as a mask source. A hidden source may feed masks; its faint selected-target outline is a UI overlay. The context-menu Mask With Top/Bottom/Put Inside actions resolve explicit sources/targets rather than making adjacency the internal authority.

Define mask coordinate space, input stage and alpha/luma/geometry mode. Transform parenting handles following, not mask evaluation or effect scope.

Evaluate each child's own appearance/effects before processing the required composed Group result. Neutral Groups avoid unnecessary isolation. Group opacity/effects and Pass Through/Isolated blending need targeted fixtures; they cannot be inferred solely from hierarchy labels.

The native0.11 subset resolves visibility, ordinary Scalar opacity, geometry
masks and twelve separable blends through one transient `evaluate_scene` tree.
One evaluated shape per leaf is shared by artwork and mask consumers. Structural
scope and world-space mask geometry are explicit; Qt/SVG consume this projection.
Compositions start with transparent artwork, independent of viewport paper UI.
Nonneutral scopes aggregate before clip/opacity/blend; neutral Groups pass through.
Renderer surface bounds and SVG reader requirements are visible capability limits,
not permission to silently flatten or omit native effects. See `docs/model-v0.md`.

## Artboards, templates and reusable sources

Artboards are output frames on their owning Composition's plane, with stable identity and output metadata. Objects may cross frames or live outside them. Ordered navigator layout, export order and actual frame coordinates are independent. Auto-tidy presentation must not change crops or translate artwork. Physical frame/content relocation is an explicit command with its impact shown.

Templates may provide optional frame/layout settings and repeated content with per-attribute inheritance/override. Reset Override differs from Detach; deleting a referenced template element requires a conflict policy. Reuse the Composition/Group/graph definition-and-instance contract rather than creating another Symbol engine. Graph editing is optional for simple placement/reuse.

Linked and Embedded resources are explicit. Show link change/missing/version state; reload uses the normal document command boundary where it changes the result. Embedded bytes are self-contained; saving a linked reference is not a backup of all external historical bytes.

## Property expression boundary

Scalar has one driven source: Binding or versioned Expression, never both.
Expression compilation is pure and transient; stable property references re-enter
the existing property dependency visitor for units, cycles and generated topology.
Requested-root transform evaluation uses that same path. The bounded v1 arithmetic
language has no script runtime or external authority. Numeric-row multiline drafts
and their validation result are UI state; only explicit Session commands modify
and persist source. A stale draft revision rejects rather than overwriting edits
from the API. SVG is an evaluated projection; native source remains authored.

## Interchange and source preservation

The optional desktop SVG reader performs memory-only interchange lowering into
existing Session commands (`src/desktop/svg_import.cpp`, logical IO responsibility).
It uses already-linked Qt Core XML and owns no editing state; core-only `nect_io`
and CLI do not acquire a Qt dependency. Host supplies bounded local bytes and
applies the complete serializable batch once for GUI/API/MCP. See `docs/svg-import.md`.

Native persistence preserves authored intent; interchange is a projection. Plan direct mapping -> geometry expansion -> bounded appearance bake -> explicit refusal. A safe bake boundary includes necessary inputs, masks, backdrop, filter support, resolution and color context; it is not guaranteed to be one layer/subtree. Preserve unrelated editability where possible and report the actual loss.

Retain imported source bytes only as provenance/recovery. Do not splice unknown private chunks into a modified file without a verified structural contract. Unknown-extension preservation must not execute unknown code.

## Persistence evolution, history and recovery

Preserve identity, units/spaces, atomic mutation and user work, not every M0 class or JSON key. When persisted meaning changes, specify the supported version transition, retain an old fixture and test load -> migrate -> edit -> save -> reopen with IDs/references preserved. Keep originals and report unsupported data. Add focused migrations when needed, not a speculative migration platform.

Non-destructive structure, operation History and recovery backups serve different purposes. The accepted direction includes a visible long retained History, within an explicit memory/disk budget. Do not interpret that as unbounded full snapshots, permanent cross-restart undo or mandatory branching history. Restore/history navigation must leave one coherent Session state.

Continuous-save work protects committed revisions separately from in-progress drafts/gestures. Distinguish pending versus durably saved versus failed revisions. Do not destroy the previous valid save before replacement is safe. Protect unnamed work through recovery storage; keep independent backup generations because autosave also records mistakes. Manual Save/Save As remains available and native saving remains separate from export.

Choose flush/cadence/retention/recovery-loss bounds with the persistence implementation and test interrupted writes, disk/permission failure, backup restore and revision readback. A successful method return is not durable-storage evidence. Keep IO off the latency-sensitive interaction path where needed. No design promises survival of all storage/hardware failures, and linked source versions outside the document are not automatically protected.

## Change impact guide

| Change                                     | Expected boundary                              | Continuity check                                   |
| ------------------------------------------ | ---------------------------------------------- | -------------------------------------------------- |
| Panel/control layout, density or labels    | Desktop/view                                   | Same document, references and undo state           |
| Operator on an existing domain             | Operator/evaluator + metadata + handles        | Old files unchanged; declared bypass behavior      |
| Text, PointSet, instances, masks or fields | Model/evaluation/IO and its view               | Explicit space/identity/version; focused migration |
| Renderer or solver replacement             | Backend/evaluation, possibly numeric semantics | Known revision/quality; representative comparisons |
| Host/codec/plugin runtime                  | Adapter plus actual capability gaps            | No second authority; explicit unsupported result   |

Use the smallest correct boundary, not the fewest lines at any cost. If an invariant blocks a real requirement, propose its bounded replacement and migration rather than preserving a known defect or rewriting unrelated subsystems.

## Same-document Composition output references (schema 31)

Composition Reference stores a stable compositionId and numeric Position. The
common Session owns selection/retarget/duplication edits; evaluate receives the
document explicitly, resolves source Output independently of layer visibility,
and includes its output revision in dependent cache keys. Missing IDs remain
saved and diagnosed; self/indirect cycles are rejected, including unused nodes.

Appearance reuse is a derived painted-group value, never saved scene snapshots:
ordered paint/image children and affine matrices render the source appearance,
while aggregate contours are only geometry for bounds/handles. Transform and Join
persist an explicit paintMode with PaintedPath sockets/output. Plain Path-only
consumers still require Convert to Path. Nested groups preserve per-child alpha,
holes, gradient IDs and image data without an artboard/background bake. Source
export restrictions propagate separately from editable character provenance.
The structural/geometry/depth budgets refuse expansion rather than truncating it.
Old documents keep their schema until this feature is authored. No external-file
identity, storage or render authority is introduced by this reference.

OS Text horizontal wrap (schema32, OS reference v4 / directwrite-v3) reuses
textWrap.width in the common prepared-text command. The immutable outline records
requested wrapWidth and overflow, axes and writing mode; source text retains only
its explicit newlines. DirectWrite whole-word breaks preserve long unbreakable
spans without clipping, while width/spacing/alignment/text and generated geometry
commit atomically. Layout advances and visible-bound anchoring keep their existing
coordinate meanings. Horizontal layout height grows independently of artboard
size; PNG retains normal artboard clipping. Full Japanese kinsoku and vertical
wrap are not claimed. Old unwrapped native requests/snapshots retain v1/v2 meanings.

Direct selection is a view-only resolver of a unique editable Output route. It
composes literal Transform matrices for displayed controls and maps pointer/world
nudge deltas back into source coordinates. Generated and branching paths are not
silently baked or assigned new ownership. Common translate-points uses the same
Curve/Multi Path/explicit Remap gesture validator, and independent handle drags
commit corner mode plus one handle in the same transaction. UI point selection
may be restored by stable ID on Undo, independently of saved authoring data.

Pen continuation extends the existing common Session Pen draft using explicit
layer/node/contour/endpoint IDs. Its preview replaces the owned layer, while new
Pen artwork still appends a private layer. Head insertion prepends IDs without
reversing existing point records or swapping handles; Multi Path global point
storage and unrelated contours retain identity. World pointer coordinates are
mapped through the same literal affine route as direct selection. One finish
commits the entire extension; cancellation and unchanged finish preserve history.
Retained Remap dependents refuse topology changes instead of silently suspending
their edits. Procedural sources require explicit authoring conversion elsewhere.

SVG parts reuse the conservative SVG syntax adapter and Composition appearance
contract. Common add-svg-part builds one hidden editable source Composition from
the parsed vector graphs, then appends a named Composition Reference to the current
Composition and joins it after the previous output. Existing artboard, document
binding, unrelated layers and authored source nodes remain intact. One command
owns import, instance and join; refusal and Undo are atomic. The saved graphs are
self-contained without a source-file dependency. No new SVG renderer, execution,
external fetching, node type or document schema is introduced. Unsupported parser
features and graph/paint limits refuse explicitly. Existing import-svg retains
its separate undoable document-replacement contract.

Desktop SVG actions use one native chooser that reads a selected UTF-8 file up to
10 MB, returns basename/contents and creates no project-file binding. This avoids
depending on HTML file-input activation after an asynchronous native unsaved-change
prompt. The same JS parser and Session command own adoption after revision and
document-generation checks. Cancel/read/parse errors preserve the current document;
browser file inputs reset before each pick so retries do not suppress change events.

Layer Solo is an optional saved boolean gated by schema33 and authored through
set-layer-state/clear-layer-solo in the common Session. Multiple Solo layers form
a top-level preview/export filter; Hide remains authoritative. It never rewrites
visible flags, and clearing/Undo restores the prior state. Canvas, hit testing and
SVG/PNG use the same visibility predicate. Composition Reference source evaluation
continues independently of top-level display filters. A persistent panel status
makes Solo's export effect visible. Structural renders retain Layers scroll along
with the existing inspector/graph/guide scroll and prevent-scroll focus restore.

The SVG adapter resolves rectangle percentages against its viewport and lowers
rounded rectangles into editable paths. To import QR-like data without one layer
per module, consecutive unnamed opaque same-color stroke-free rectangles can be
combined into bounded closed-contour sources. The shared raw-path/geometry budgets
remain intact; transparent paints, gradients, arbitrary paths and named layers are
kept separate. This does not introduce permissive SVG execution or external assets.
