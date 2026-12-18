import { invoke, isTauri } from '@tauri-apps/api/core';

export const RELEASE_PAGE_URL = 'https://github.com/46slv/Nect/releases/tag/latest-main';

const nativeError = (error) => {
  throw error instanceof Error ? error : Error(String(error));
};

export async function checkForUpdate() {
  if (!isTauri()) {
    return {
      status: 'unavailable',
      current: null,
      latest: null,
      reason: 'browser',
      message: 'Automatic updates apply only to the Windows desktop app.',
    };
  }
  return invoke('check_for_update').catch(nativeError);
}

export async function applyPortableUpdate() {
  if (!isTauri()) throw Error('Portable updates require the Windows desktop app');
  return invoke('apply_portable_update').catch(nativeError);
}

export async function openReleasePage(url = RELEASE_PAGE_URL) {
  if (!isTauri()) throw Error('Opening the release page requires the Windows desktop app');
  return invoke('open_release_page', { url }).catch(nativeError);
}

function formatShortCommit(value) {
  return typeof value === 'string' && value.length >= 8 ? value.slice(0, 8) : '';
}

function appendTextRow(container, doc, label, value, className = '') {
  const row = doc.createElement('p');
  if (className) row.className = className;
  const strong = doc.createElement('strong');
  strong.textContent = `${label}: `;
  const span = doc.createElement('span');
  span.textContent = value;
  row.append(strong, span);
  container.append(row);
  return row;
}

export function createPortableUpdater({
  isDesktop = false,
  document: doc,
  checkForUpdate: checkUpdateFn = checkForUpdate,
  applyPortableUpdate: applyUpdateFn = applyPortableUpdate,
  openReleasePage: openReleaseFn = openReleasePage,
  releasePageUrl = RELEASE_PAGE_URL,
  isDirty = () => false,
  hasPendingEdits = () => false,
  guardUnsaved = async () => true,
  flushRecovery = async () => {},
  notify = () => {},
  onDialogOpen = () => {},
  onDialogClose = () => {},
} = {}) {
  let checking = false;
  let applying = false;
  let autoStarted = false;
  let latestResult = null;
  let activeApp = null;
  let activeDialog = null;
  let fallbackReleaseUrl = null;

  function sync(app = activeApp) {
    if (app) activeApp = app;
    if (!isDesktop || !activeApp) return;

    const projectMenuItems = [...activeApp.querySelectorAll('header .command-menu')]
      .find((menu) => menu.querySelector('summary')?.textContent === 'Project')
      ?.querySelector('.command-menu-items');
    if (projectMenuItems) {
      let checkButton = projectMenuItems.querySelector('[data-action="check-updates"]');
      if (!checkButton) {
        checkButton = doc.createElement('button');
        checkButton.type = 'button';
        checkButton.dataset.action = 'check-updates';
        projectMenuItems.append(checkButton);
      }
      checkButton.textContent = checking ? 'Checking for updates…' : 'Check for updates';
      checkButton.disabled = checking || applying;
    }

    const footer = activeApp.querySelector('footer.status');
    if (!footer) return;
    const existingAction = footer.querySelector('[data-action="review-update"]');
    const available = latestResult?.status === 'update_available' && latestResult.latest;
    if (!available) {
      existingAction?.remove();
      return;
    }

    const button = existingAction || doc.createElement('button');
    if (!existingAction) {
      button.type = 'button';
      button.className = 'status-update-button';
      button.dataset.action = 'review-update';
      const trailingMeta = [...footer.children].find(
        (child) =>
          child.tagName === 'SPAN' &&
          !child.classList.contains('message') &&
          !child.classList.contains('spacer'),
      );
      if (trailingMeta) footer.insertBefore(button, trailingMeta);
      else footer.append(button);
    }
    const short = formatShortCommit(latestResult.latest.shortCommit || latestResult.latest.commit);
    button.textContent = short ? `Update available (${short})` : 'Update available';
    button.title = latestResult.latest.commitSubject || 'Review available update';
    button.disabled = applying;
  }

  async function runCheck({ interactive = false, app = activeApp } = {}) {
    if (!isDesktop) return null;
    if (app) activeApp = app;
    if (checking || applying) return null;
    checking = true;
    sync();
    if (interactive) notify('Checking for updates…');

    let outcome;
    try {
      outcome = await checkUpdateFn();
    } catch (error) {
      checking = false;
      sync();
      if (interactive) {
        notify(error?.message || 'Update check failed.', true);
      }
      return null;
    }

    checking = false;
    latestResult = outcome ?? null;
    sync();

    if (!interactive) {
      return outcome ?? null;
    }

    switch (outcome?.status) {
      case 'update_available': {
        const short = formatShortCommit(outcome.latest?.shortCommit || outcome.latest?.commit);
        notify(short ? `Update available (${short})` : 'Update available');
        openUpdateDialog(activeApp);
        break;
      }
      case 'up_to_date': {
        const short = formatShortCommit(
          outcome.current?.shortCommit || outcome.current?.commit || outcome.latest?.shortCommit,
        );
        notify(short ? `Nect is up to date (${short})` : 'Nect is up to date');
        break;
      }
      case 'dev_build': {
        notify(
          outcome.message || 'Development build: automatic updates apply to published main builds.',
        );
        break;
      }
      default: {
        notify(outcome?.message || 'Update check failed.', true);
        break;
      }
    }
    return outcome ?? null;
  }

  function startAutomaticCheck(app = activeApp) {
    if (!isDesktop || autoStarted) return Promise.resolve(null);
    autoStarted = true;
    return runCheck({ interactive: false, app });
  }

  function checkManually(app = activeApp) {
    return runCheck({ interactive: true, app });
  }

  function openUpdateDialog(app = activeApp) {
    if (app) activeApp = app;
    if (!isDesktop || latestResult?.status !== 'update_available' || !latestResult.latest) {
      return null;
    }
    if (activeDialog?.isConnected) return activeDialog;

    const latest = latestResult.latest;
    const current = latestResult.current;
    const previousFocus = doc.activeElement;
    fallbackReleaseUrl = latest.releaseUrl || releasePageUrl;

    const dialog = doc.createElement('dialog');
    dialog.className = 'portable-update-dialog';
    dialog.setAttribute('aria-labelledby', 'portable-update-heading');

    const form = doc.createElement('form');
    form.method = 'dialog';

    const heading = doc.createElement('h3');
    heading.id = 'portable-update-heading';
    heading.textContent = 'Update available';
    form.append(heading);

    const details = doc.createElement('div');
    details.className = 'portable-update-meta';
    const nextShort = formatShortCommit(latest.shortCommit || latest.commit);
    const currentShort = formatShortCommit(current?.shortCommit || current?.commit);
    appendTextRow(
      details,
      doc,
      'Latest build',
      `v${latest.version} (${nextShort || latest.commit})`,
    );
    if (currentShort) {
      appendTextRow(details, doc, 'Current build', `v${current.version} (${currentShort})`);
    }
    if (latest.publishedAt) {
      appendTextRow(details, doc, 'Published', latest.publishedAt);
    }
    form.append(details);

    if (latest.commitSubject) {
      const subjectLabel = doc.createElement('p');
      subjectLabel.className = 'portable-update-subject-label';
      subjectLabel.textContent = 'Latest change:';
      const subject = doc.createElement('p');
      subject.className = 'portable-update-subject';
      subject.dataset.updateSubject = '';
      subject.textContent = latest.commitSubject;
      form.append(subjectLabel, subject);
    }

    const dirtyNote = doc.createElement('p');
    dirtyNote.className = 'portable-update-dirty';
    dirtyNote.setAttribute('role', 'note');
    dirtyNote.hidden = !isDirty();
    dirtyNote.textContent =
      'You have unsaved changes. Nect will ask you to save or discard them before restarting.';
    form.append(dirtyNote);

    const status = doc.createElement('output');
    status.className = 'portable-update-status';
    status.setAttribute('role', 'status');
    form.append(status);

    const footer = doc.createElement('footer');
    const applyButton = doc.createElement('button');
    applyButton.type = 'button';
    applyButton.dataset.updateAction = 'apply';
    applyButton.textContent = 'Update & Restart';

    const releaseButton = doc.createElement('button');
    releaseButton.type = 'button';
    releaseButton.dataset.updateAction = 'release';
    releaseButton.textContent = 'Open release page';

    const closeButton = doc.createElement('button');
    closeButton.type = 'button';
    closeButton.dataset.updateAction = 'close';
    closeButton.textContent = 'Later';

    footer.append(closeButton, releaseButton, applyButton);
    form.append(footer);
    dialog.append(form);

    const setStatus = (text, bad = false) => {
      status.textContent = text;
      status.dataset.error = bad ? 'true' : 'false';
    };

    const setBusy = (busy) => {
      applyButton.disabled = busy;
      closeButton.disabled = busy;
    };

    const cleanup = () => {
      if (activeDialog === dialog) activeDialog = null;
      dialog.remove();
      onDialogClose(dialog);
      if (previousFocus?.isConnected && typeof previousFocus.focus === 'function') {
        previousFocus.focus({ preventScroll: true });
      }
    };

    dialog.addEventListener('cancel', (event) => {
      if (applying) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      if (dialog.open) dialog.close();
      else cleanup();
    });
    dialog.addEventListener('close', cleanup);

    closeButton.addEventListener('click', () => {
      if (applying) return;
      if (dialog.open) dialog.close();
      else cleanup();
    });

    releaseButton.addEventListener('click', async () => {
      const targetUrl = fallbackReleaseUrl || releasePageUrl;
      try {
        await openReleaseFn(targetUrl);
      } catch (error) {
        const message = error?.message || 'Could not open release page.';
        setStatus(message, true);
        notify(message, true);
      }
    });

    applyButton.addEventListener('click', async () => {
      if (applying) return;
      dirtyNote.hidden = !isDirty();
      if (hasPendingEdits()) {
        const message = 'Finish or cancel the active edit before updating.';
        setStatus(message, true);
        notify(message, true);
        return;
      }
      let approved = false;
      try {
        approved = await guardUnsaved('updating Nect');
      } catch (error) {
        const message = error?.message || 'Finish or cancel the active edit before updating.';
        setStatus(message, true);
        notify(message, true);
        return;
      }
      if (!approved) {
        setStatus('Update cancelled. Your unsaved changes were kept.', false);
        return;
      }
      if (hasPendingEdits()) {
        const message = 'Finish or cancel the active edit before updating.';
        setStatus(message, true);
        notify(message, true);
        return;
      }

      applying = true;
      setBusy(true);
      sync();
      setStatus('Downloading and verifying update…', false);

      try {
        await flushRecovery();
        const applyResult = await applyUpdateFn();
        if (applyResult?.applied) {
          const message = applyResult.message || 'Update verified. Restarting Nect…';
          setStatus(message, false);
          notify(message);
          return;
        }
        applying = false;
        setBusy(false);
        sync();
        if (applyResult?.releaseUrl) {
          fallbackReleaseUrl = applyResult.releaseUrl;
        }
        const message = applyResult?.message || 'Could not apply update.';
        setStatus(message, true);
        notify(message, true);
      } catch (error) {
        applying = false;
        setBusy(false);
        sync();
        const message = error?.message || 'Could not apply update.';
        setStatus(message, true);
        notify(message, true);
      }
    });

    doc.body.append(dialog);
    activeDialog = dialog;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    onDialogOpen(dialog);
    return dialog;
  }

  return {
    sync,
    startAutomaticCheck,
    checkManually,
    openUpdateDialog,
    getState: () => ({
      checking,
      applying,
      result: latestResult,
    }),
  };
}
