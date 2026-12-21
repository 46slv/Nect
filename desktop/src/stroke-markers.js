import { formatSvgNumber } from './svg-number-format.js';

// Pure marker projection shared by core validation/renderElement. Markers use
// markerUnits="strokeWidth" and orient="auto-start-reverse", so width, color,
// alpha and start/end direction stay consistent in Canvas, SVG and PNG.
export const STROKE_MARKERS = Object.freeze([
  'none',
  'triangle',
  'open',
  'circle',
  'square',
  'diamond',
  'bar',
]);
export const STROKE_MARKER_LABELS = Object.freeze({
  none: 'None',
  triangle: 'Triangle',
  open: 'Open',
  circle: 'Circle',
  square: 'Square',
  diamond: 'Diamond',
  bar: 'Bar',
});

const MARKERS = Object.freeze({
  triangle: {
    size: 4,
    refX: 9,
    refY: 5,
    body: (color, opacity) =>
      `<path d="M1 1.2L9 5L1 8.8Z" fill="${color}" fill-opacity="${opacity}"/>`,
  },
  open: {
    size: 4,
    refX: 9,
    refY: 5,
    body: (color, opacity) =>
      `<path d="M1 1.4L9 5L1 8.6" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  circle: {
    size: 3.6,
    refX: 5,
    refY: 5,
    body: (color, opacity) =>
      `<circle cx="5" cy="5" r="4" fill="${color}" fill-opacity="${opacity}"/>`,
  },
  square: {
    size: 3.6,
    refX: 5,
    refY: 5,
    body: (color, opacity) =>
      `<rect x="1" y="1" width="8" height="8" fill="${color}" fill-opacity="${opacity}"/>`,
  },
  diamond: {
    size: 3.6,
    refX: 5,
    refY: 5,
    body: (color, opacity) =>
      `<path d="M5 1L9 5L5 9L1 5Z" fill="${color}" fill-opacity="${opacity}"/>`,
  },
  bar: {
    size: 3.6,
    refX: 5,
    refY: 5,
    body: (color, opacity) =>
      `<rect x="4" y="1" width="2" height="8" fill="${color}" fill-opacity="${opacity}"/>`,
  },
});

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character],
  );

/** Validate one Stroke node marker setting; undefined means the default 'none'. */
export function validateStrokeMarker(value, label = 'marker') {
  if (value === undefined) return 'none';
  if (!STROKE_MARKERS.includes(value)) throw Error(`Invalid stroke ${label} marker`);
  return value;
}

// Only non-default markers enter evaluated strokes. This keeps existing
// evaluated paint objects and serialized documents byte-identical.
export function strokeMarkerStyle(markerStart, markerEnd) {
  const start = validateStrokeMarker(markerStart, 'start'),
    end = validateStrokeMarker(markerEnd, 'end');
  return {
    ...(start === 'none' ? {} : { markerStart: start }),
    ...(end === 'none' ? {} : { markerEnd: end }),
  };
}

export function markerDefinitionMarkup(id, kind, stroke, precision) {
  const marker = MARKERS[kind],
    color = escape(stroke.hex),
    opacity = formatSvgNumber(stroke.alpha, precision);
  return `<marker id="${escape(id)}" viewBox="0 0 10 10" markerWidth="${marker.size}" markerHeight="${marker.size}" refX="${marker.refX}" refY="${marker.refY}" orient="auto-start-reverse" markerUnits="strokeWidth">${marker.body(color, opacity)}</marker>`;
}

export function markerReferenceAttributes(startId, endId) {
  return `${startId ? ` marker-start="url(#${escape(startId)})"` : ''}${endId ? ` marker-end="url(#${escape(endId)})"` : ''}`;
}

// One context per renderElement call. IDs are deterministic for the same
// traversal and prefixed by the caller's scene-local gradient ID so markers
// never collide across layers, viewers or repeated contour groups.
export function createStrokeMarkerContext(prefix, precision) {
  const safePrefix = String(prefix ?? 'nect').replace(/[^A-Za-z0-9_-]/g, '-') || 'nect';
  const definitions = [],
    cache = new Map();
  let next = 0;
  return {
    reference(kind, stroke) {
      if (kind === undefined || kind === 'none') return null;
      const marker = MARKERS[kind];
      if (!marker) throw Error('Invalid stroke marker');
      const opacity = formatSvgNumber(stroke.alpha, precision),
        key = `${kind}\u0000${stroke.hex}\u0000${opacity}`;
      let id = cache.get(key);
      if (!id) {
        id = `nect-marker-${safePrefix}-${kind}-${++next}`;
        cache.set(key, id);
        definitions.push(markerDefinitionMarkup(id, kind, stroke, precision));
      }
      return id;
    },
    takeDefs() {
      if (!definitions.length) return '';
      const markup = `<defs>${definitions.join('')}</defs>`;
      definitions.length = 0;
      return markup;
    },
  };
}
