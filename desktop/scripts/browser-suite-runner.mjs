import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Preserve the original test:e2e order. Each file still owns its browser/assertions.
export const browserTestFiles = Object.freeze([
  'tests/blank-artwork.e2e.js',
  'tests/pen-artwork.e2e.js',
  'tests/artwork-workflow.e2e.js',
  'tests/artwork-multi-move.e2e.js',
  'tests/artwork-alignment.e2e.js',
  'tests/node-output-alignment.e2e.js',
  'tests/artwork-distribution.e2e.js',
  'tests/artwork-gap-distribution.e2e.js',
  'tests/artwork-deletion.e2e.js',
  'tests/artwork-duplication.e2e.js',
  'tests/artwork-multi-duplication.e2e.js',
  'tests/artwork-ordering.e2e.js',
  'tests/editor.e2e.js',
  'tests/text.e2e.js',
  'tests/text-trial-feedback.e2e.js',
  'tests/canvas-in-place.e2e.js',
  'tests/system-font.e2e.js',
  'tests/guides.e2e.js',
  'tests/layout-guides.e2e.js',
  'tests/images.e2e.js',
  'tests/artboard-units.e2e.js',
  'tests/color.e2e.js',
  'tests/graph-navigation.e2e.js',
  'tests/graph-pan-joystick.e2e.js',
  'tests/graph-interaction-feedback.e2e.js',
  'tests/view-navigation.e2e.js',
  'tests/paint.e2e.js',
  'tests/linear-gradient.e2e.js',
  'tests/radial-gradient.e2e.js',
  'tests/closed-offset.e2e.js',
  'tests/text-path.e2e.js',
  'tests/math.e2e.js',
  'tests/wiring.e2e.js',
  'tests/creation.e2e.js',
  'tests/join-stroke.e2e.js',
  'tests/polygon-star.e2e.js',
  'tests/transform-anchor.e2e.js',
  'tests/position-reference.e2e.js',
  'tests/numeric-scrub.e2e.js',
  'tests/artboard-pan.e2e.js',
  'tests/text-position-output.e2e.js',
  'tests/character-position.e2e.js',
  'tests/null-position.e2e.js',
  'tests/vector-position.e2e.js',
  'tests/transform-handles.e2e.js',
  'tests/artwork-snap.e2e.js',
  'tests/vector-reference.e2e.js',
  'tests/character-transform.e2e.js',
  'tests/object-resize.e2e.js',
  'tests/rich-text.e2e.js',
  'tests/text-wrap.e2e.js',
  'tests/axis-drag.e2e.js',
  'tests/character-numeric-scrub.e2e.js',
  'tests/pair-kerning.e2e.js',
  'tests/editor-names-bypass.e2e.js',
  'tests/reference-status-help.e2e.js',
  'tests/canvas-transient-panels.e2e.js',
  'tests/browser-open-retry.e2e.js',
  'tests/angular-gradient.e2e.js',
  'tests/polar-transform.e2e.js',
  'tests/layer-duplicate-expression-refs.e2e.js',
  'tests/numeric-render-race.e2e.js',
  'tests/project-integrity-ui.e2e.js',
  'tests/text-inspector-layout.e2e.js',
  'tests/asset-library.e2e.js',
  'tests/asset-library-catalog.e2e.js',
  'tests/workspace-panels.e2e.js',
  'tests/asset-drag.e2e.js',
  'tests/color-coverage.e2e.js',
  'tests/shared-colors-panel.e2e.js',
  'tests/harmony-wheel-panel.e2e.js',
  'tests/ui-review-captures.e2e.js',
  'tests/raster-direct-png.e2e.js',
  'tests/composition-point-selection.e2e.js',
  'tests/svg-to-png.e2e.js',
  'tests/unified-font-picker.e2e.js',
  'tests/font-picker-live-preview.e2e.js',
  'tests/private-font-flow.e2e.js',
  'tests/ui-font.e2e.js',
  'tests/hsl-workspace-integration.e2e.js',
  'tests/ui-sound.e2e.js',
  'tests/workspace-escape.e2e.js',
  'tests/key-color-recipe-panel.e2e.js',
  'tests/key-color-artwork-status.e2e.js',
  'tests/workspace-colors-ime.e2e.js',
  'tests/workspace-assets-ime.e2e.js',
  'tests/numeric-control-behavior.e2e.js',
  'tests/point-spacing-scrub.e2e.js',
  'tests/document-guide-numeric.e2e.js',
  'tests/png-ppi-scrub.e2e.js',
  'tests/hsl-popover-numeric-scrub.e2e.js',
  'tests/asset-library-bootstrap.e2e.js',
  'tests/asset-drag-composition-stale.e2e.js',
  'tests/workspace-stack.e2e.js',
  'tests/workspace-tools-placement.e2e.js',
  'tests/shared-color-delete.e2e.js',
  'tests/shared-color-order.e2e.js',
  'tests/shared-color-copy.e2e.js',
  'tests/curve-point-reference-ui.e2e.js',
  'tests/curve-handle-reference-ui.e2e.js',
  'tests/curve-point-picker.e2e.js',
  'tests/cross-artwork-reference-ui.e2e.js',
  'tests/cross-composition-reference-ui.e2e.js',
  'tests/qualified-color-reference-ui.e2e.js',
  'tests/cross-composition-vector-reference-ui.e2e.js',
  'tests/color-value.e2e.js',
  'tests/shared-color-paints.e2e.js',
  'tests/project-composition-import.e2e.js',
  'tests/composition-import-selection.e2e.js',
  'tests/shared-color-uses.e2e.js',
  'tests/boolean-artwork-move.e2e.js',
  'tests/composition-rename.e2e.js',
  'tests/composition-delete.e2e.js',
  'tests/variable-composition-switch.e2e.js',
  'tests/close-recovery-race.e2e.js',
  'tests/node-clipboard.e2e.js',
  'tests/layer-clipboard-owner.e2e.js',
  'tests/composition-viewer-state.e2e.js',
  'tests/layer-folders.e2e.js',
  'tests/node-foundation-toggle.e2e.js',
  'tests/node-foundation-simplify.e2e.js',
  'tests/node-foundation-expand-stroke.e2e.js',
  'tests/node-foundation-pucker-bloat.e2e.js',
  'tests/node-foundation-wave.e2e.js',
  'tests/node-foundation-twist.e2e.js',
  'tests/node-foundation-bend.e2e.js',
  'tests/node-foundation-taper.e2e.js',
  'tests/node-foundation-auto-handles.e2e.js',
  'tests/node-foundation-smooth.e2e.js',
  'tests/node-foundation-roughen.e2e.js',
  'tests/node-foundation-mirror.e2e.js',
  'tests/node-foundation-corner-round.e2e.js',
  'tests/node-foundation-text-to-path.e2e.js',
  'tests/node-foundation-set-closure.e2e.js',
  'tests/node-foundation-vector-transform.e2e.js',
  'tests/node-foundation-output.e2e.js',
  'tests/node-foundation-radial.e2e.js',
  'tests/node-foundation-primitives.e2e.js',
  'tests/node-foundation-subdivide.e2e.js',
  'tests/node-foundation-resample.e2e.js',
  'tests/node-foundation-trim.e2e.js',
  'tests/node-foundation-path-start.e2e.js',
  'tests/node-foundation-dash.e2e.js',
  'tests/node-foundation-convert-to-path.e2e.js',
  'tests/effects-panel.e2e.js',
  'tests/asset-folder-favorites.e2e.js',
  'tests/node-foundation-fill.e2e.js',
  'tests/blend.e2e.js',
  'tests/tangent-path.e2e.js',
  'tests/text-ime-missing-glyph.e2e.js',
  'tests/project-manager.e2e.js',
  'tests/artwork-quick-controls.e2e.js',
  'tests/eyedropper.e2e.js',
  'tests/artwork-gradient-move.e2e.js',
  'tests/gradient-handles.e2e.js',
  'tests/portable-updater.e2e.js',
  'tests/illustrator-shortcuts.e2e.js',
  'tests/stroke-arrowheads.e2e.js',
  'tests/rectangle-live-corners.e2e.js',
  'tests/measure-guides.e2e.js',
  'tests/curve-numeric-input.e2e.js',
  'tests/style-cascade-parity.e2e.js',
  'tests/graph-wire-direction.e2e.js',
]);

const signalExitCodes = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 };

// Each test file belongs to one shard. The original order remains inside
// each shard; the default invocation still runs the entire list serially.
export function selectBrowserShard(args, files = browserTestFiles) {
  if (args.length === 0) return files;
  const match =
    args.length === 2 && args[0] === '--shard'
      ? /^([1-9][0-9]*)\/([1-9][0-9]*)$/.exec(args[1])
      : null;
  if (!match) throw new Error('Usage: browser-suite-runner.mjs [--shard INDEX/TOTAL]');
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (
    !Number.isSafeInteger(index) ||
    !Number.isSafeInteger(total) ||
    index > total ||
    total > files.length
  ) {
    throw new Error('Require 1 <= INDEX <= TOTAL <= browser test count');
  }
  return files.filter((_, offset) => offset % total === index - 1);
}

export async function runBrowserSuite({
  files = browserTestFiles,
  spawnChild = spawn,
  signalSource = process,
  cwd = fileURLToPath(new URL('..', import.meta.url)),
  log = console.log,
} = {}) {
  const results = [];
  let activeChild = null;
  let interruptedBy = null;
  let infrastructureError = null;
  const handlers = new Map();

  for (const signal of Object.keys(signalExitCodes)) {
    const handler = () => {
      interruptedBy ??= signal;
      // Do not signal Vite, other suites, process groups, or unrelated browsers.
      // Browser descendants remain the individual test/Playwright owner's concern.
      try {
        activeChild?.kill(signal);
      } catch (error) {
        infrastructureError = error;
      }
    };
    handlers.set(signal, handler);
    signalSource.on(signal, handler);
  }

  try {
    for (const file of files) {
      if (interruptedBy || infrastructureError) break;
      log(`[${results.length + 1}/${files.length}] RUN ${file}`);
      const result = await new Promise((resolve) => {
        let child;
        try {
          child = spawnChild(process.execPath, [file], {
            cwd,
            env: process.env,
            stdio: 'inherit',
          });
          activeChild = child;
        } catch (error) {
          resolve({ file, status: 'error', error });
          return;
        }
        let error = null;
        child.once('error', (cause) => {
          error = cause;
        });
        // Wait for close, not just exit, before starting the next child.
        child.once('close', (code, signal) => {
          activeChild = null;
          resolve({
            file,
            code,
            signal,
            error,
            status: interruptedBy
              ? 'interrupted'
              : error || signal || code === null
                ? 'error'
                : code === 0
                  ? 'passed'
                  : 'failed',
          });
        });
      });
      results.push(result);
      const detail = result.error
        ? result.error.message
        : result.signal || (result.code === undefined ? '' : `exit ${result.code}`);
      log(`[${results.length}/${files.length}] ${result.status.toUpperCase()} ${file} (${detail})`);
      if (result.status === 'error') {
        infrastructureError = result.error ?? new Error(`Child ended unexpectedly: ${detail}`);
      }
    }
  } finally {
    for (const [signal, handler] of handlers) signalSource.off(signal, handler);
  }

  const status = interruptedBy
    ? 'interrupted'
    : infrastructureError
      ? 'infrastructure-error'
      : 'completed';
  const passed = results.filter((result) => result.status === 'passed').length;
  const failed = results.filter((result) => result.status === 'failed').length;
  const errors = results.filter((result) => result.status === 'error').length;
  const interrupted = results.filter((result) => result.status === 'interrupted').length;
  const notRun = files.length - results.length;
  log(
    `Browser suite ${status === 'completed' ? 'complete' : 'incomplete'}: ` +
      `${passed} passed, ${failed} failed, ${errors} errors, ` +
      `${interrupted} interrupted, ${notRun} not run` +
      (interruptedBy ? ` (${interruptedBy})` : ''),
  );
  return {
    status,
    exitCode: interruptedBy
      ? signalExitCodes[interruptedBy]
      : infrastructureError || failed
        ? 1
        : 0,
    results,
    signal: interruptedBy,
    error: infrastructureError,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let files;
  try {
    files = selectBrowserShard(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
  if (files) {
    const result = await runBrowserSuite({ files });
    process.exitCode = result.exitCode;
  }
}
