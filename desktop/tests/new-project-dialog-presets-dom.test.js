import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { chooseNewProjectSize } from '../src/new-project-dialog.js';
import { displayLengthToDocumentUnits } from '../src/artboard-units.js';
import { PROJECT_PRESET_STORAGE_KEY } from '../src/project-presets.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    dump: () => Object.fromEntries(values),
  };
}

function setupDom(t) {
  const win = new Window({ url: 'http://localhost:5173' });
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'KeyboardEvent', 'PointerEvent'])
    globalThis[key] = win[key];
  globalThis.requestAnimationFrame = () => 0;
  t.after(() => win.happyDOM.abort());
  return win;
}

function openDialog(win, options = {}) {
  const promise = chooseNewProjectSize({
    width: 960,
    height: 540,
    isCurrent: () => true,
    ...options,
  });
  const dialog = win.document.querySelector('dialog.new-project-dialog');
  assert.ok(dialog?.open, 'dialog opens modally');
  return { promise, dialog };
}

function setInput(win, input, value) {
  input.value = value;
  input.dispatchEvent(new win.Event('input', { bubbles: true }));
}

function selectUnit(win, dialog, unit) {
  const select = dialog.querySelector('[name="unit"]');
  select.value = unit;
  select.dispatchEvent(new win.Event('change', { bubbles: true }));
}

test('legacy 960x540 prefill submits in one click and keeps Escape/composition cancellation', async (t) => {
  const win = setupDom(t);
  const storage = memoryStorage();
  const { dialog, promise } = openDialog(win, { storage });
  const width = dialog.querySelector('[name="width"]');
  const height = dialog.querySelector('[name="height"]');
  const submit = dialog.querySelector('button[type="submit"]');
  assert.deepEqual([width.value, height.value], ['960', '540']);
  assert.equal(dialog.querySelector('[name="unit"]').value, 'px');
  assert.equal(dialog.querySelector('[name="locationId"]'), null);
  assert.equal(submit.disabled, false);
  assert.equal(
    dialog.querySelector('[data-preset-tab="web"]').getAttribute('aria-selected'),
    'true',
  );
  assert.ok(dialog.querySelector('[data-preset-select="web-nect-default"]'));
  submit.click();
  const result = await promise;
  assert.deepEqual(result, {
    width: 960,
    height: 540,
    unit: 'px',
    name: 'Untitled',
    locationId: null,
    subpath: '',
  });
  const stored = JSON.parse(storage.getItem(PROJECT_PRESET_STORAGE_KEY));
  assert.equal(stored.recent.length, 1);
  assert.equal(stored.recent[0].width, 960);
  assert.equal(stored.recent[0].height, 540);
  assert.equal(stored.recent[0].unit, 'px');

  const second = openDialog(win, { storage });
  const secondDialog = second.dialog;
  const secondWidth = secondDialog.querySelector('[name="width"]');
  for (const value of ['', '0', '-1', '100001']) {
    setInput(win, secondWidth, value);
    assert.equal(secondDialog.querySelector('button[type="submit"]').disabled, true, value);
  }
  setInput(win, secondWidth, '960');
  secondWidth.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  assert.equal(
    secondDialog.querySelector('button[type="submit"]').disabled,
    false,
    'numeric dimensions never take a text composition lock',
  );
  secondDialog.dispatchEvent(new win.Event('cancel', { cancelable: true }));
  assert.equal(await second.promise, null, 'numeric composition cannot lock dialog close');
  assert.equal(win.document.querySelector('dialog.new-project-dialog'), null);

  const third = openDialog(win, { storage });
  const thirdName = third.dialog.querySelector('[name="projectName"]');
  thirdName.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  third.dialog.dispatchEvent(new win.Event('cancel', { cancelable: true }));
  assert.equal(third.dialog.isConnected, true, 'active name composition still guards Escape');
  thirdName.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
  third.dialog.dispatchEvent(new win.Event('cancel', { cancelable: true }));
  assert.equal(await third.promise, null, 'focusout releases a stale name composition latch');
  assert.equal(win.document.querySelector('dialog.new-project-dialog'), null);

  const fourth = openDialog(win, { storage });
  const fourthName = fourth.dialog.querySelector('[name="projectName"]');
  fourthName.dispatchEvent(new win.CompositionEvent('compositionstart', { bubbles: true }));
  win.dispatchEvent(new win.Event('blur'));
  fourth.dialog.dispatchEvent(new win.Event('cancel', { cancelable: true }));
  assert.equal(await fourth.promise, null, 'window blur releases a stale name composition latch');
  assert.equal(win.document.querySelector('dialog.new-project-dialog'), null);
});

test('category tabs, A4 mm preset, unit conversion and independent orientation buttons work', async (t) => {
  const win = setupDom(t);
  const storage = memoryStorage();
  const { dialog, promise } = openDialog(win, { storage });
  const width = dialog.querySelector('[name="width"]');
  const height = dialog.querySelector('[name="height"]');
  const unit = dialog.querySelector('[name="unit"]');
  const name = dialog.querySelector('[name="projectName"]');

  dialog.querySelector('[data-preset-tab="print"]').click();
  assert.equal(
    dialog.querySelector('[data-preset-tab="print"]').getAttribute('aria-selected'),
    'true',
  );
  assert.equal(dialog.querySelectorAll('[data-preset-card]').length, 6);
  dialog.querySelector('[data-preset-select="print-a4"]').click();
  assert.deepEqual([width.value, height.value, unit.value], ['210', '297', 'mm']);
  const landscape = dialog.querySelector('[data-orientation="landscape"]');
  const portrait = dialog.querySelector('[data-orientation="portrait"]');
  assert.equal(landscape.getAttribute('aria-pressed'), 'false');
  assert.equal(portrait.getAttribute('aria-pressed'), 'true');

  landscape.click();
  assert.deepEqual([width.value, height.value], ['297', '210']);
  assert.equal(landscape.getAttribute('aria-pressed'), 'true');
  assert.equal(portrait.getAttribute('aria-pressed'), 'false');
  portrait.click();
  assert.deepEqual([width.value, height.value], ['210', '297']);
  assert.equal(landscape.getAttribute('aria-pressed'), 'false');
  assert.equal(portrait.getAttribute('aria-pressed'), 'true');

  selectUnit(win, dialog, 'cm');
  assert.deepEqual([width.value, height.value], ['21', '29.7']);
  selectUnit(win, dialog, 'px');
  assert.ok(Math.abs(Number(width.value) - displayLengthToDocumentUnits(210, 'mm')) < 1e-9);
  assert.ok(Math.abs(Number(height.value) - displayLengthToDocumentUnits(297, 'mm')) < 1e-9);
  selectUnit(win, dialog, 'mm');
  assert.deepEqual([Number(width.value), Number(height.value)], [210, 297]);

  setInput(win, name, 'A4 Poster');
  dialog.querySelector('button[type="submit"]').click();
  const result = await promise;
  assert.equal(result.unit, 'mm');
  assert.equal(result.name, 'A4 Poster');
  assert.ok(Math.abs(result.width - displayLengthToDocumentUnits(210, 'mm')) < 1e-9);
  assert.ok(Math.abs(result.height - displayLengthToDocumentUnits(297, 'mm')) < 1e-9);
  assert.equal(result.locationId, null);
  const stored = JSON.parse(storage.getItem(PROJECT_PRESET_STORAGE_KEY));
  assert.equal(stored.recent[0].name, 'A4 Poster');
  assert.equal(stored.recent[0].unit, 'mm');
  assert.equal(stored.recent[0].width, 210);
  assert.equal(stored.recent[0].height, 297);

  const reopened = openDialog(win, { storage });
  reopened.dialog.querySelector('[data-preset-tab="recent"]').click();
  const recentCard = reopened.dialog.querySelector('[data-preset-card]');
  assert.ok(recentCard);
  assert.match(recentCard.textContent, /A4 Poster/);
  assert.match(recentCard.textContent, /210 × 297 mm/);
  reopened.dialog.querySelector('[data-cancel]').click();
  assert.equal(await reopened.promise, null);
});

test('Save preset adds a Custom card, persists it, and Delete removes it', async (t) => {
  const win = setupDom(t);
  const storage = memoryStorage();
  const { dialog, promise } = openDialog(win, { storage });
  const name = dialog.querySelector('[name="projectName"]');
  setInput(win, name, 'Business card');
  selectUnit(win, dialog, 'mm');
  setInput(win, dialog.querySelector('[name="width"]'), '91');
  setInput(win, dialog.querySelector('[name="height"]'), '55');
  dialog.querySelector('[data-save-preset]').click();
  assert.equal(
    dialog.querySelector('[data-preset-tab="custom"]').getAttribute('aria-selected'),
    'true',
  );
  const cards = dialog.querySelectorAll('[data-preset-card]');
  assert.equal(cards.length, 1);
  assert.match(cards[0].textContent, /Business card/);
  assert.match(cards[0].textContent, /91 × 55 mm/);
  const stored = JSON.parse(storage.getItem(PROJECT_PRESET_STORAGE_KEY));
  assert.equal(stored.custom.length, 1);
  assert.equal(stored.custom[0].name, 'Business card');
  assert.equal(stored.custom[0].width, 91);
  assert.equal(stored.custom[0].unit, 'mm');

  dialog.querySelector('[data-preset-tab="web"]').click();
  dialog.querySelector('[data-preset-tab="custom"]').click();
  assert.equal(dialog.querySelectorAll('[data-preset-card]').length, 1);
  dialog.querySelector('[data-preset-delete]').click();
  assert.equal(dialog.querySelectorAll('[data-preset-card]').length, 0);
  assert.match(dialog.querySelector('[data-preset-panel]').textContent, /No custom presets/i);
  assert.deepEqual(JSON.parse(storage.getItem(PROJECT_PRESET_STORAGE_KEY)).custom, []);

  setInput(win, dialog.querySelector('[name="width"]'), '');
  dialog.querySelector('[data-save-preset]').click();
  assert.match(dialog.querySelector('form > output').textContent, /Enter valid dimensions/);
  dialog.querySelector('[data-cancel]').click();
  assert.equal(await promise, null);
});

test('Save location appears only for desktop libraries and Add folder selects the new folder', async (t) => {
  const win = setupDom(t);
  const locations = [
    { id: 'loc-a', name: 'Projects', kind: 'local' },
    { id: 'loc-b', name: 'Drive', kind: 'google_drive' },
  ];
  const web = openDialog(win, {
    desktop: false,
    locations,
    defaultLocationId: 'loc-a',
    storage: memoryStorage(),
  });
  assert.equal(web.dialog.querySelector('[name="locationId"]'), null);
  web.dialog.querySelector('button[type="submit"]').click();
  assert.equal((await web.promise).locationId, null);

  const desktop = openDialog(win, {
    desktop: true,
    locations,
    defaultLocationId: 'loc-a',
    selectedLocationId: 'loc-b',
    subpath: 'Campaigns',
    storage: memoryStorage(),
    onAddLocation: async () => ({
      locations: [...locations, { id: 'loc-c', name: 'New Folder' }],
      defaultLocationId: 'loc-a',
      addedId: 'loc-c',
    }),
  });
  const dialog = desktop.dialog;
  const select = dialog.querySelector('[name="locationId"]');
  assert.equal(select.value, 'loc-b');
  assert.match(dialog.querySelector('[data-selected-subpath]').textContent, /Drive \/ Campaigns/);
  dialog.querySelector('[data-add-location]').click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(select.value, 'loc-c');
  assert.deepEqual(
    [...select.options].map((option) => option.value),
    ['', 'loc-a', 'loc-b', 'loc-c'],
  );
  assert.match(dialog.querySelector('[data-selected-subpath]').textContent, /New Folder/);
  assert.doesNotMatch(dialog.querySelector('[data-selected-subpath]').textContent, /Campaigns/);
  setInput(win, dialog.querySelector('[name="projectName"]'), 'Invoice');
  dialog.querySelector('button[type="submit"]').click();
  const result = await desktop.promise;
  assert.equal(result.name, 'Invoice');
  assert.equal(result.locationId, 'loc-c');
  assert.equal(result.subpath, '');

  const empty = openDialog(win, { desktop: true, locations: [], storage: memoryStorage() });
  assert.equal(empty.dialog.querySelector('[name="locationId"]').value, '');
  empty.dialog.querySelector('button[type="submit"]').click();
  const emptyResult = await empty.promise;
  assert.equal(emptyResult.locationId, null);
  assert.equal(emptyResult.subpath, '');

  // The registered default library (standard Documents library on first run)
  // is preselected so creating a project saves without another choice.
  const preset = openDialog(win, {
    desktop: true,
    locations: [
      { id: 'loc-docs', name: 'Nect Projects', kind: 'local' },
      { id: 'loc-b', name: 'Drive', kind: 'google_drive' },
    ],
    defaultLocationId: 'loc-docs',
    storage: memoryStorage(),
  });
  const presetSelect = preset.dialog.querySelector('[name="locationId"]');
  assert.equal(presetSelect.value, 'loc-docs');
  assert.match(preset.dialog.querySelector('[data-selected-subpath]').textContent, /Nect Projects/);
  setInput(win, preset.dialog.querySelector('[name="projectName"]'), 'First Project');
  preset.dialog.querySelector('button[type="submit"]').click();
  const presetResult = await preset.promise;
  assert.equal(presetResult.locationId, 'loc-docs');
  assert.equal(presetResult.name, 'First Project');
});
