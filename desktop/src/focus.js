// Stable editor-control identity across a structural render; no selector interpolation.
const focusTargets = 'input,select,textarea,button,[tabindex="0"],[data-workspace-focus-target]';
// Presentation-only dataset flags flip while an expression draft is open; the
// control itself is the same input and must keep focus across a render.
const transientDatasetKeys = new Set(['numericExpression', 'scrubStep']);
function stableDataset(el) {
  const data = {};
  for (const [key, value] of Object.entries(el.dataset))
    if (!transientDatasetKeys.has(key)) data[key] = value;
  return data;
}
function identity(el, normalizeOrdinals = true) {
  const field = el.closest('.field[data-node]');
  const colorRow = el.closest('[data-shared-color-row]');
  const colorAction = colorRow && el.matches('[data-shared-color-copy-toggle]');
  const rawLabel = colorAction ? null : el.getAttribute('aria-label');
  // Guide/Point/Remap rows derive their display ordinal from sibling order.
  // Ordinal digits are presentation only; stable data-* / id / field keys carry
  // the identity across insertion or removal of a sibling row.
  const label = normalizeOrdinals && rawLabel !== null ? rawLabel.replace(/\d+/g, '#') : rawLabel;
  return JSON.stringify({
    zone: el.closest('.inspector-body') ? 'inspector' : el.closest('.graph') ? 'graph' : 'app',
    node: el.closest('.node')?.dataset.id,
    field: field ? [field.dataset.node, field.dataset.key] : null,
    tag: el.tagName,
    id: el.id,
    color: colorAction ? colorRow.dataset.sharedColorRow : undefined,
    label,
    data: stableDataset(el),
  });
}
export function captureFocus(root) {
  const el = root.ownerDocument.activeElement;
  if (!el || !root.contains(el) || !el.matches(focusTargets)) return null;
  return {
    identity: identity(el),
    exactIdentity: identity(el, false),
    colorRow: el.closest('[data-shared-color-row]')?.dataset.sharedColorRow,
    value: el.value,
    cleanNumber:
      el.matches('input[type=number]') && el.value === el.defaultValue && !el.validity.badInput,
    numericExpression: el.matches('input[data-numeric-expression]'),
    start: el.selectionStart,
    end: el.selectionEnd,
    direction: el.selectionDirection,
  };
}
export function restoreFocus(root, state) {
  if (!state) return;
  const candidates = [...root.querySelectorAll(focusTargets)].filter(
    (candidate) =>
      identity(candidate) === state.identity &&
      !candidate.disabled &&
      !candidate.closest('[data-shared-color-row][hidden], [data-shared-color-row][inert]') &&
      (!candidate.hasAttribute('data-workspace-focus-target') ||
        !candidate.closest('[hidden], [inert]')),
  );
  // Prefer the exact pre-render label when several stable controls share data.
  // Otherwise a unique stable-key match restores a row whose ordinal label
  // shifted; ambiguous stable matches refuse rather than retarget another row.
  let el = candidates.find(
    (candidate) => !state.exactIdentity || identity(candidate, false) === state.exactIdentity,
  );
  if (!el && candidates.length === 1) el = candidates[0];
  if (!el) {
    const row =
      state.colorRow &&
      [...root.querySelectorAll('[data-shared-color-row]')].find(
        (candidate) => candidate.dataset.sharedColorRow === state.colorRow,
      );
    const filter = row?.hidden && root.querySelector('[data-shared-color-filter]');
    if (filter && !filter.closest('[hidden], [inert]')) filter.focus({ preventScroll: true });
    return;
  }
  el.focus({ preventScroll: true });
  // An expression draft (-, .5, 1+2) switches a number control to text input.
  // Reapply that editing mode before carrying its draft into the fresh element.
  if (state.numericExpression && el.matches('input[type="number"]')) {
    el.type = 'text';
    el.inputMode = 'decimal';
    el.dataset.numericExpression = 'true';
  }
  // Keep a draft that has not emitted change yet. Committed edits live in the model.
  if (
    !state.cleanNumber &&
    el.matches('input:not([type=file]):not([type=checkbox]):not([type=color]),textarea')
  )
    el.value = state.value;
  if (state.start !== null && state.start !== undefined && el.setSelectionRange)
    try {
      el.setSelectionRange(state.start, state.end, state.direction);
    } catch {}
}
