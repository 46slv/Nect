import {
  TANGENT_CIRCLE_LIMIT,
  parseTangentParamKey,
  readTangentCircle,
  tangentCircleKey,
} from './tangent-circles-protocol.js';
import { buildTangentPath } from './tangent-path-geometry.js';

export function tangentParameterLabel(key) {
  return { center: 'Position', radius: 'Radius', clockwise: 'Wrap' }[
    parseTangentParamKey(key)?.field
  ];
}

export function tangentCirclePanel(node, { selectedId, locked, inspector, result, field, esc }) {
  const ids = node.tangentCircleIds;
  const button = (action, label, id, disabled = false) =>
    `<button type="button" class="mini" data-tangent-action="${action}"${id ? ` data-tangent-id="${esc(id)}"` : ''} ${disabled ? 'disabled' : ''}>${label}</button>`;

  let diagnostic = '';
  try {
    result?.run(node.id);
  } catch (error) {
    const pair = error.pair ?? error.circleIds;
    diagnostic =
      Array.isArray(pair) && pair.length === 2 && pair.every((id) => ids.includes(id))
        ? 'Circles ' +
          (ids.indexOf(pair[0]) + 1) +
          ' and ' +
          (ids.indexOf(pair[1]) + 1) +
          ': no common tangent.'
        : error.message;
  }

  const rows = ids
    .map((id, index) => {
      const active = id === selectedId;
      const summary = 'Circle ' + (index + 1);
      const fields = ['clockwise', 'radius', 'center']
        .map((name) => {
          const key = tangentCircleKey(id, name);
          return field(node, key, node.params[key], inspector);
        })
        .join('');
      return `<details class="tangent-circle-row" data-tangent-row="${esc(id)}" ${active ? 'open' : ''}>
      <summary>
        <span class="tangent-grip" data-tangent-grip draggable="${!locked}" title="Drag to reorder" aria-hidden="true">⠿</span>
        <button type="button" class="tangent-pick" data-tangent-select="${esc(id)}" aria-pressed="${active}">${summary}</button>
      </summary>
      <div class="tangent-circle-fields" role="group" aria-label="${summary}">
        ${fields}
        <div class="tangent-row-actions">
          ${button('up', 'Move up', id, locked || index === 0)}
          ${button('down', 'Move down', id, locked || index === ids.length - 1)}
          ${button('duplicate', 'Duplicate', id, locked || ids.length >= TANGENT_CIRCLE_LIMIT)}
          ${button('delete', 'Delete', id, locked || ids.length <= 1)}
        </div>
      </div>
    </details>`;
    })
    .join('');
  return `<section class="tangent-circles" data-tangent-node="${esc(node.id)}" aria-label="Tangent Path circles">
    ${button('add', '+ Add Circle', null, locked || ids.length >= TANGENT_CIRCLE_LIMIT)}
    ${diagnostic ? `<p class="warning tangent-diagnostic" role="status">${esc(diagnostic)}</p>` : ''}
    ${rows}
  </section>`;
}

export function tangentCanvasRows(node, result) {
  return node.tangentCircleIds.map((id) => {
    try {
      const row = readTangentCircle(id, (key) => result.parameterValue(node.id, key));
      if (row.radius > 0 && Number.isFinite(row.radius) && row.center.every(Number.isFinite))
        return { ...row, evaluated: true };
    } catch {
      // Keep the authored circle visible so a driven error can still be repaired.
    }
    return { ...readTangentCircle(id, (key) => node.params[key].value), evaluated: false };
  });
}

function canvasLine(a, b, className) {
  return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${className}"/>`;
}

function snapOverlay(snap, size, width, height) {
  if (!snap) return '';
  if (snap.kind === 'axes') {
    return snap.matches
      .map(({ axis, coordinate }) =>
        axis === 'x'
          ? canvasLine([coordinate, 0], [coordinate, height], 'tangent-snap-guide')
          : canvasLine([0, coordinate], [width, coordinate], 'tangent-snap-guide'),
      )
      .join('');
  }
  if (snap.kind === 'radius' || snap.kind === 'external-radius') {
    const [x, y] = snap.center;
    return `<circle cx="${x}" cy="${y}" r="${snap.radius}" class="tangent-snap-guide"/>`;
  }
  return (
    canvasLine(snap.from, snap.to, 'tangent-snap-guide') +
    `<circle cx="${snap.to[0]}" cy="${snap.to[1]}" r="${size}" class="tangent-snap-guide"/>`
  );
}

export function tangentCanvasOverlay(node, result, options) {
  const { selectedId, scale, esc, snap, width, height } = options;
  const rows = tangentCanvasRows(node, result);
  const ordered = rows.filter((row) => row.id !== selectedId);
  ordered.push(...rows.filter((row) => row.id === selectedId));
  const size = 4 / scale;
  let contacts = '';
  if (rows.every((row) => row.evaluated)) {
    try {
      contacts = buildTangentPath(rows, node.id)
        .guides.joins.map(({ from, to, direction }) => {
          const end = [from[0] + 3 * size * direction[0], from[1] + 3 * size * direction[1]];
          const arrow = [-1, 1]
            .map((side) =>
              canvasLine(
                end,
                [
                  end[0] - size * (direction[0] + side * direction[1]),
                  end[1] - size * (direction[1] - side * direction[0]),
                ],
                'tangent-contact-direction',
              ),
            )
            .join('');
          return (
            canvasLine(from, end, 'tangent-contact-direction') +
            arrow +
            [from, to]
              .map(
                ([x, y]) => `<circle class="tangent-contact" cx="${x}" cy="${y}" r="${size / 2}"/>`,
              )
              .join('')
          );
        })
        .join('');
    } catch {
      // The same evaluation issue is shown in the selected node's panel.
    }
  }
  const circles = ordered
    .map(({ id, center: [x, y], radius, evaluated }) => {
      const selected = id === selectedId;
      const restriction = (field) => {
        const parameter = node.params[tangentCircleKey(id, field)];
        return options.locked || parameter.locked || parameter.source || parameter.expression;
      };
      return `<g class="tangent-circle-guide${selected ? ' selected' : ''}${evaluated ? '' : ' unavailable'}" data-tangent-guide="${esc(id)}">
      <circle class="tangent-circle-outline" cx="${x}" cy="${y}" r="${radius}"/>
      <circle class="tangent-center-hit" cx="${x}" cy="${y}" r="${2 * size}" data-tangent-handle="center" data-tangent-id="${esc(id)}" data-tangent-node-id="${esc(node.id)}" aria-label="Circle center" aria-disabled="${!!restriction('center')}"/>
      ${canvasLine([x - size, y], [x + size, y], 'tangent-center-mark')}
      ${canvasLine([x, y - size], [x, y + size], 'tangent-center-mark')}
      ${selected ? `<circle class="tangent-radius-handle" cx="${x + radius}" cy="${y}" r="${size}" data-tangent-handle="radius" data-tangent-id="${esc(id)}" data-tangent-node-id="${esc(node.id)}" aria-label="Circle radius" aria-disabled="${!!restriction('radius')}"/>` : ''}
    </g>`;
    })
    .join('');
  return `<g class="tangent-canvas-editor">${contacts}${circles}${snapOverlay(snap, size, width, height)}</g>`;
}
