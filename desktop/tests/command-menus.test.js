import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { ensureCommandMenus } from '../src/command-menus.js';

test('command menus are idempotent and preserve an open Import menu', () => {
  const window = new Window();
  const app = window.document.createElement('div');
  app.innerHTML = `<header><div class="brand">Nect</div>
    <button data-action="import-svg">Import SVG</button>
    <button data-action="import-image">Import image</button>
    <button data-action="add-svg-part">Add SVG</button>
    <button data-action="new">New</button><button data-action="open">Open</button>
    <button data-action="save">Save</button><button data-action="save-as">Save As</button>
    <button data-action="export">Export</button><button data-action="export-png">PNG</button>
    <select id="png-scale"><option>1</option></select></header>`;
  window.document.body.append(app);

  ensureCommandMenus(app, window.document);
  const menu = [...app.querySelectorAll('.command-menu')].find(
    (entry) => entry.querySelector('summary')?.textContent === 'Project',
  );
  const importMenu = [...app.querySelectorAll('.command-menu')].find(
    (entry) => entry.querySelector('summary')?.textContent === 'Import',
  );
  const svg = importMenu.querySelector('[data-action="import-svg"]');
  importMenu.open = true;
  ensureCommandMenus(app, window.document);

  assert.equal(app.querySelectorAll('.command-menu').length, 3);
  assert.equal(importMenu.isConnected, true);
  assert.equal(importMenu.open, true);
  assert.equal(importMenu.querySelector('[data-action="import-svg"]'), svg);
  assert.equal(menu?.querySelector('summary')?.textContent, 'Project');
  assert.equal(
    importMenu.querySelector('[data-action="import-composition"]')?.textContent,
    'Project composition',
  );

  const menus = [...app.querySelectorAll('.command-menu')];
  const exportMenu = menus.find(
    (entry) => entry.querySelector('summary')?.textContent === 'Export',
  );
  for (const active of [menus[0], menus[1], exportMenu, menus[0]]) {
    active.open = true;
    active.dispatchEvent(new window.Event('toggle'));
    assert.equal(menus.filter((entry) => entry.open).length, 1);
    assert.equal(active.open, true);
  }
  menus.forEach((entry) => (entry.open = false));
  assert.equal(
    menus.some((entry) => entry.open),
    false,
  );
});

test('toolbar grouping keeps labeled output and history controls reachable once', () => {
  const window = new Window();
  const app = window.document.createElement('div');
  app.innerHTML = `<header><div class="brand">Nect</div>
    <button data-action="new">New</button><button data-action="open">Open</button>
    <button data-action="save">Save</button><button data-action="save-as">Save As</button>
    <button data-action="add-composition">Add composition</button><button data-action="asset-library">Assets</button>
    <button data-action="export">Export SVG</button><button data-action="export-png">Export PNG</button>
    <select id="svg-export-sizing" aria-label="SVG output sizing"></select>
    <select id="svg-export-unit" aria-label="SVG export units"></select>
    <select id="svg-export-precision" aria-label="SVG geometry precision"></select>
    <select id="png-export-mode" aria-label="PNG size mode"></select>
    <label>PPI<input id="png-ppi"></label><output data-png-dimensions></output>
    <details id="export-presets"><summary>Export presets</summary></details>
    <button data-action="undo">Undo</button><button data-action="redo">Redo</button></header>`;
  window.document.body.append(app);
  ensureCommandMenus(app, window.document);
  const output = app.querySelector('[data-output-settings]');
  assert.ok(output);
  for (const [id, label] of [
    ['svg-export-sizing', 'SVG sizing'],
    ['svg-export-unit', 'SVG units'],
    ['svg-export-precision', 'SVG precision'],
    ['png-export-mode', 'PNG size mode'],
  ]) {
    assert.equal(output.querySelectorAll(`#${id}`).length, 1);
    assert.equal(output.querySelector(`#${id}`).parentElement.textContent, label);
  }
  assert.ok(output.querySelector('#export-presets'));
  assert.ok(app.querySelector('[aria-label="History"] [data-action="undo"]'));
  const assets = app.querySelector('.command-menu [data-action="asset-library"]');
  assert.ok(assets);
  const project = assets.closest('details');
  let delivered = 0;
  app.addEventListener('click', (event) => {
    if (event.target === assets) delivered++;
  });
  project.open = true;
  assets.click();
  assert.equal(delivered, 1, 'the original action is delivered once');
  assert.equal(project.open, false, 'the menu no longer occludes the opened panel');
  window.happyDOM.abort();
});

test('desktop Projects button stays beside the brand and Project Manager joins the Project menu', () => {
  const window = new Window();
  const app = window.document.createElement('div');
  app.innerHTML = `<header><div class="brand">Nect</div>
    <button data-action="project-manager">Projects</button>
    <button data-action="new">New</button><button data-action="open">Open</button>
    <button data-action="save">Save</button><button data-action="save-as">Save As</button></header>`;
  window.document.body.append(app);
  ensureCommandMenus(app, window.document);
  const project = [...app.querySelectorAll('.command-menu')].find(
    (entry) => entry.querySelector('summary')?.textContent === 'Project',
  );
  const managerEntry = project.querySelector('[data-action="project-manager-menu"]');
  assert.ok(managerEntry);
  assert.equal(managerEntry.textContent, 'Project Manager');
  assert.equal(managerEntry.closest('.command-menu'), project);
  const headerButton = app.querySelector('header > [data-action="project-manager"]');
  assert.ok(headerButton);
  assert.equal(headerButton.textContent, 'Projects');
  assert.equal(headerButton.closest('.command-menu'), null);
  window.happyDOM.abort();
});
