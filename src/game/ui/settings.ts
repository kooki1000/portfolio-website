/* The settings menu: opened from the menu, closed by its button, Escape or a click outside. */
import type { Mode } from '../logic/day.ts';

export function createSettings(
  root: HTMLElement,
  options: {
    /** Called as the menu opens, to put the town at rest. */
    onOpen(): void;
    onTime(mode: Mode): void;
    onStartOver(): void;
  },
) {
  const dialog = root.querySelector<HTMLDialogElement>('[data-settings]')!;
  const opener = root.querySelector<HTMLButtonElement>('[data-open-settings]')!;

  opener.addEventListener('click', () => {
    options.onOpen();
    dialog.showModal();
  });
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
  // A click on what lies behind the menu comes to the dialog itself, outside its box.
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) dialog.close();
  });
  dialog.querySelector('[data-start-over]')!.addEventListener('click', () => {
    dialog.close();
    options.onStartOver();
  });
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-mode]')) {
    button.addEventListener('click', () => options.onTime(button.dataset.mode as Mode));
  }
  // Leave nothing focused, so the next Enter or Space is not taken by the Settings button. A
  // question asked on the way out keeps the focus on its answers.
  dialog.addEventListener('close', () => {
    if (document.activeElement === opener) opener.blur();
  });

  return {
    /** The button that opens the menu, to be shown once the town is drawn. */
    opener,
    get open() {
      return dialog.open;
    },
  };
}
