# Workspace drawers (trial)

Release policy: panels use fixed positions. Arrangement changes are development-time
improvements, not a user-configurable Adobe-style docking feature. The trial
controls below do not authorize a generic docking or movable-panel system.

The later [Workspace action](https://app.notion.com/p/40ffd279a6f38132856ce92091df60ea)
authorizes staged implementation; it does not itself establish subjective product
acceptance. The editor's job is artwork creation and graph editing; the Artboard and Node Graph
remain the primary working surfaces. The creation rail normally belongs to the
upper surface. Side drawers are secondary overlays bounded by the Artboard
viewport, and the lower graph occupies the workspace width.

## Ownership and interaction

`workspace-panels.js` owns only drawer selection, focus, portal geometry and
view preferences. Its small panel definition list binds existing owners: Assets
and project Shared Colors on the left; Layers, Alignment and Inspector on the
right. One side is active at a time, and the three right rail buttons are
independent single-panel toggles: pressing a button opens only its own panel,
pressing it again closes it, and pressing another button switches to that panel.
Layers and Inspector are not co-visible and have no vertical split, splitter
handle or split-ratio preference. Layers retains the Artboard settings. The
Alignment panel and the canvas toolbar Align control remain available and use
the same right-side selection. This routing is a reversible trial.

The optional Tools above Inspector control moves the existing creation controls
into Inspector while that single panel is open. Closing Inspector, selecting
Alignment or selecting Layers returns them to the left rail; reopening Inspector
restores the chosen view preference. The same commands and DOM are used, no
document or History entry is created, and keyboard focus and horizontal scrolling
remain available at constrained widths. This is an arrangement trial, not a
general docking or pinning system.

The document and Session own artwork, selection targets, commands, validation,
preview and history. Moving, showing, hiding or restoring a panel is not an edit.
An Asset drag retains the library's live DOM and original Session capture while
briefly retreating the left overlay. The canvas transform must not change. A
successful placement uses its existing command and one Undo; cancellation or a
stale result does not commit. Color controls keep their existing live gesture
and one-Undo behavior; there is no new color-to-canvas drag capability here.

Drawer preferences use a separate view-only key. They do not serialize input
focus, transient drag or authored document state. The saved `active` value
restores the previously open panel; invalid, obsolete or older preferences,
including retired split ratios, are ignored without blocking editing. Native
modal dialogs and focused editors own Escape:
an editor can cancel its active interaction without a global drawer or popover
close, and IME composition is protected. From a non-editing surface Escape
dismisses the appropriate transient panel or drawer. A closed panel must not
expose interactive hit surfaces.
In Viewers mode the left Assets/Color overlay is temporarily hidden and inert,
while the right editing panel remains available for viewer assignment; returning
to Artwork restores the retained left panel if no other drawer replaced it. The
open right drawer reserves the lower Artboard boundary bar's height inside its
own box, so its scrollport ends above that bar and the bar never intercepts the
panel's bottom-right controls. A minimum upper-pane height keeps the edge
controls usable at a short split while preserving the graph below.

## Design and evidence

The accepted edge silhouette is a functional navigation cue, not a generic
icon rail; stable hit areas and visible states fit inside it. Cool neutral
surfaces, restrained focus/selection accents, dense but readable controls and
persistent spatial orientation support the creative workflow. Familiar desktop
shortcuts and the existing semantic commands take priority over decorative
motion. Narrow windows constrain secondary overlays rather than changing the
Artboard/graph layout; reduced motion does not remove state feedback.

Verify both fit and manual canvas transforms, unchanged graph geometry,
exclusive side switching, single right-panel toggles and dismissal, boundary-bar
clearance for each open right panel, native asset drag/cancel and stale
requests, focus/IME and modal Escape, and same-condition rendered states. A
passing browser test is not Windows native GUI or commercial-font acceptance.

Interface typography is centralized in `--ui-font-family` and UI weight-role
tokens. These style controls and labels only; changing the stack does not edit
artwork Text, font sources, project serialization or history. The selected UI face is IBM Plex Sans JP Light (300), with Regular (400)
for small functional labels, using the original complete hinted WOFF2 files.
The fallback stack remains available. No user font file or new font-selection
feature is included in this trial.

The bundled files and unchanged SIL OFL 1.1 notice come from
[IBM/plex](https://github.com/IBM/plex) commit
`71f558992315a12ca1f06a2215d57962a1992162`, under
`packages/plex-sans-jp/fonts/complete/woff2/hinted/` and
`packages/plex-sans-jp/LICENSE.txt`. Light SHA-256:
`4d40f9921e3467d01acf4d356b19754b1a80c65e24841dc79644134233f6002d`;
Regular SHA-256:
`ec27e9b75cd90a6f7abe96ede49d00b151eb5b1c2c886bfe9b4fc845f40be1ff`.
Browser loading and rendered glyph quality remain separate verification steps.

The full Node test command uses one worker. Windows CI runs `41153528942` and
`41156675209` encountered allocation failures under the default concurrency,
and `41159239890` also failed with four workers. Serial execution bounds peak
contention without skipping tests. A subsequent full run is required as evidence.
