# Missing-glyph text editing placeholders

Typing Japanese into an ordinary Text node whose selected font lacks those
glyphs used to erase the whole layer from the Canvas. `layoutText` threw
`Missing glyphs in selected font`, so `evaluate(layer)` returned no path, every
shape from that layer disappeared, and the only warning lived in the closed
Inspector while the status bar said `Updated`.

## Contract

- Strict `layoutText` callers still throw the same missing-glyph error.
- Interactive evaluation (`evaluateText`) requests `allowMissingGlyphs: true`.
  Missing characters shape with the selected font's real `.notdef` outline, so
  the text remains visible as hollow placeholder boxes while supported glyphs
  keep their normal outlines. A font whose `.notdef` has an empty outline still
  gets hollow metric-based placeholder boxes. Vertical layout keeps `.notdef`
  instead of requesting a vertical substitution.
- The evaluation result keeps `error` set to the missing-glyph message even
  though it now also has a drawable `path`. `exportSVG`, conversions and other
  guards that inspect the error therefore still refuse a lossy export.
- Canvas rendering, selection overlays and Canvas inline editing render when a
  path exists; other hard evaluation errors still have no path.
- The Text draft preview and commit surface the missing-glyph message in the
  always-visible status bar as an error, and normal `Updated` no longer hides
  it. Loading a font that covers the characters clears the error and replaces
  the placeholder boxes with real outlines.

The authored text, character identity map, Session history, Undo/Redo, save and
reopen are unchanged. This is display fallback only, not silent replacement:
no new font bytes or schema fields are introduced.

## Evidence

- `tests/text-missing-glyph-fallback.test.js`: strict throw, `.notdef` boxes
  (horizontal and vertical, including a font with an empty `.notdef` outline),
  drawable path plus error in crisp and cached evaluation, export refusal, and
  clearing the error with a supported edit.
- `tests/rich-text-dom.test.js`: missing-glyph typography repair keeps a
  drawable preview path alongside the error.
- `tests/text-ime-missing-glyph.e2e.js`: real Chromium composition sequence via
  CDP into a default-font Text node, placeholder persistence, status/warning,
  private draft, one-step Undo/Redo, Tofu canvas inline editing, export refusal,
  and real Japanese outlines after loading a Japanese-capable font.
