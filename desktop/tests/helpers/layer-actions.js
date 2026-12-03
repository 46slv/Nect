import { ensureWorkspacePanel } from './workspace-panels.js';

// Open the row disclosure with the same keyboard action available to users.
export async function revealLayerAction(page, action) {
  await ensureWorkspacePanel(page, 'layers');
  const row = action.locator(
    'xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " layer ")][1]',
  );
  const details = row.locator(':scope > details.layer-menu');
  if ((await details.getAttribute('open')) === null)
    await details.locator(':scope > summary').press('Enter');
}
