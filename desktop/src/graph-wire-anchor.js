// Viewport-space anchors for graph wires. A closed <details> section or a
// collapsed node body hides a port without necessarily zeroing its layout box
// in every browser, so an unrendered port must fall back to a visible edge:
// the enclosing disclosure row or the node header.

function boxLeft(rect) {
  return rect.left ?? rect.x ?? 0;
}

function boxTop(rect) {
  return rect.top ?? rect.y ?? 0;
}

function boxRight(rect) {
  return rect.right ?? boxLeft(rect) + (rect.width ?? 0);
}

function center(rect) {
  return { x: boxLeft(rect) + (rect.width ?? 0) / 2, y: boxTop(rect) + (rect.height ?? 0) / 2 };
}

function hasBox(rect) {
  return (
    !!rect &&
    Number.isFinite(boxLeft(rect)) &&
    Number.isFinite(boxTop(rect)) &&
    Number.isFinite(rect.width) &&
    Number.isFinite(rect.height)
  );
}

export function enclosingClosedDetails(element) {
  let closed = null;
  for (let parent = element?.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName !== 'DETAILS' || parent.open) continue;
    const summary = [...(parent.children || [])].find((child) => child.tagName === 'SUMMARY');
    if (summary?.contains(element)) continue;
    // Every enclosing closed section hides its inner section headers too, so
    // the outermost closed section owns the visible edge.
    closed = parent;
  }
  return closed;
}

export function isPortRendered(port, rect = port.getBoundingClientRect()) {
  if (!hasBox(rect) || !(rect.width > 0 && rect.height > 0)) return false;
  if (enclosingClosedDetails(port)) return false;
  for (let el = port; el; el = el.parentElement) if (el.hidden) return false;
  if (typeof port.checkVisibility === 'function') {
    try {
      if (!port.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }))
        return false;
    } catch {
      // Older DOM implementations may reject option objects.
    }
  }
  return true;
}

function directSummary(details) {
  return (
    [...(details.children || [])].find((child) => child.tagName === 'SUMMARY') ||
    details.querySelector?.(':scope > summary') ||
    null
  );
}

export function sectionAnchor(details, side = 'input') {
  const summary = directSummary(details);
  if (!summary) return null;
  const rect = summary.getBoundingClientRect?.();
  if (!hasBox(rect) || !(rect.width > 0 && rect.height > 0)) return null;
  return {
    x: side === 'output' ? boxRight(rect) : boxLeft(rect),
    y: boxTop(rect) + rect.height / 2,
  };
}

export function headerAnchor(node, side = 'input') {
  const head =
    [...(node.children || [])].find((child) => child.classList?.contains('node-head')) ||
    node.querySelector?.(':scope > .node-head') ||
    node;
  const rect = head.getBoundingClientRect?.();
  if (!hasBox(rect)) return null;
  return {
    x: side === 'output' ? boxRight(rect) : boxLeft(rect),
    y: boxTop(rect) + rect.height / 2,
  };
}

export function resolvePortAnchor(port, side = 'input') {
  if (!port) return null;
  const node = port.closest?.('.node') || null;
  const collapsed = !!node?.classList?.contains('collapsed');
  // The header output socket stays rendered with the node header; every other
  // port in a collapsed node is replaced by the header edge as its anchor.
  const headerPort = side === 'output' && !!port.closest?.('.node-head');
  if ((!collapsed || headerPort) && isPortRendered(port))
    return center(port.getBoundingClientRect());
  if (collapsed) {
    const header = headerAnchor(node, side);
    if (header) return { ...header, edge: 'header' };
  }
  const details = enclosingClosedDetails(port);
  if (details) {
    const section = sectionAnchor(details, side);
    if (section) return { ...section, edge: 'summary' };
  }
  if (node) {
    const header = headerAnchor(node, side);
    if (header) return { ...header, edge: 'header' };
  }
  const rect = port.getBoundingClientRect?.();
  return hasBox(rect) ? center(rect) : null;
}

export function graphAnchor(graphRect, zoom, anchor) {
  return [(anchor.x - boxLeft(graphRect)) / zoom, (anchor.y - boxTop(graphRect)) / zoom];
}
