import test from 'node:test';
import assert from 'node:assert/strict';
import { mockIPC, clearMocks } from '@tauri-apps/api/mocks';

test('native export keeps write errors readable and cancellation distinct from success', async (t) => {
  globalThis.window = {};
  globalThis.isTauri = true;
  t.after(() => {
    clearMocks();
    delete globalThis.window;
    delete globalThis.isTauri;
  });
  const { saveFile } = await import('../src/storage.js');
  for (const [kind, command, content] of [
    ['svg', 'save_document', '<svg/>'],
    ['png', 'save_png', new Blob([new Uint8Array([137, 80, 78, 71])])],
  ]) {
    let reply = () => Promise.reject('File is in use');
    mockIPC((actual) => {
      assert.equal(actual, command);
      return reply();
    });
    const save = () => saveFile(content, 'export.' + kind, kind);
    await assert.rejects(save, { name: 'Error', message: 'File is in use' });
    for (const saved of [false, true]) {
      reply = () => saved;
      assert.equal(await save(), saved);
    }
  }
});
