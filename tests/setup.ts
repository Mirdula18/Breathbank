import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// Lazy chunks (Home Air Lab, summary, AI layer) can take several seconds to transform under full-suite load.
configure({ asyncUtilTimeout: 10_000 });

// jsdom lacks the modal dialog API; emulate just enough for <dialog>.
if (
  typeof HTMLDialogElement !== 'undefined' &&
  !(
    'showModal' in HTMLDialogElement.prototype &&
    typeof HTMLDialogElement.prototype.showModal === 'function'
  )
) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

afterEach(() => {
  cleanup();
  // Server tests run in the node environment, which has no Web Storage.
  if (typeof localStorage === 'undefined') return;
  localStorage.clear();
  sessionStorage.clear();
});
