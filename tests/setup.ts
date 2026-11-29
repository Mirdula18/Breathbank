import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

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
  localStorage.clear();
  sessionStorage.clear();
});
