# Effects panel

The Effects drawer provides search and Apply for a single visible, unlocked
Circle, Ellipse, Rectangle, Polygon, Star, or unattached Text artwork whose
output is `Path → Fill → Output`. Search for Transform or Geometry Repeater.
The panel identifies the two nodes between which it will insert the effect.
Transform starts as an identity. Geometry Repeater starts with the node's default
linear repeat. Other routes, shared consumers, locked inputs and the node limit
are refused.

The panel captures the selected artwork and Session/project identity at display
time. Apply rechecks that state, and the Session replans the exact typed edge on a
detached candidate before one History commit. In the original three-card layout,
Geometry Repeater opens a column before Fill so the chain reads left to right.
In manually arranged layouts the new card occupies an unused column and existing
card positions are preserved. Node and point IDs, paint, and unrelated
connections are retained. The result opens in the Inspector. Normal Save/Open
stores ordinary nodes and connections.

The selected effect can be added to or removed from Favorites with the star
button. Favorites use the effect's stable entry ID and appear first in search
results. They are workspace preferences in local storage, not Project edits or
History entries. Unavailable effect IDs are retained; unreadable preferences or
failed writes do not replace the saved list. Applying a favorite still uses the
same selected-artwork and Session checks as every other effect.

This is a partial REQ-22 route, not a complete effect library or Macro workflow.
The existing named node presets retain their detached snapshot behavior; they are
not registered Macro instances. Macro publication, controls, and cross-document
reuse remain separate work.

The focused browser test covers search, favorite persistence, Apply, initial paint, Inspector editing,
canvas movement, Undo/Redo, Save/Open, and stale controls. Workspace and Session
tests cover selection, composition, unavailable routes and guarded reentry.
Native WebView2 and physical IME acceptance are not established by those tests.
