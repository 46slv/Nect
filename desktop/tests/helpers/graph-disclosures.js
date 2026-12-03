// Open the same disclosure a user operates before interacting with a graph control.
export async function openGraphControl(control) {
  const disclosure = control.locator(
    'xpath=ancestor::details[contains(concat(" ", normalize-space(@class), " "), " node-actions-menu ") or contains(concat(" ", normalize-space(@class), " "), " field-source-picker ")][1]',
  );
  if ((await disclosure.count()) && !(await disclosure.evaluate((el) => el.open)))
    await disclosure.locator(':scope > summary').click();
  return control;
}
