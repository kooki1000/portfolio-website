/* The settings menu: opened from the menu, closed by its button, Escape or a click outside. */
import type { Mode } from '../logic/day.ts';

export function createSettings(
  root: HTMLElement,
  options: {
    /** Called as the menu opens, to put the town at rest. */
    onOpen(): void;
    onTime(mode: Mode): void;
    /** Whether sound is on as the page opens. */
    sound: boolean;
    onSound(on: boolean): void;
    onStartOver(): void;
    /** Called once the menu has gone. */
    onClose(): void;
  },
) {
  const dialog = root.querySelector<HTMLDialogElement>('[data-settings]')!;
  const opener = root.querySelector<HTMLButtonElement>('[data-open-settings]')!;

  opener.addEventListener('click', () => {
    options.onOpen();
    dialog.showModal();
    // Start on a choice that is marked already, so that there is only one cursor. A row that a
    // game hides cannot take it.
    const marked = dialog.querySelectorAll<HTMLElement>('[aria-pressed="true"], [aria-current]');
    [...marked].find((choice) => choice.offsetParent)?.focus();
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
  const switches = [...dialog.querySelectorAll<HTMLButtonElement>('[data-sound]')];
  const showSound = (on: boolean) => {
    for (const button of switches) {
      button.setAttribute('aria-pressed', String((button.dataset.sound === 'on') === on));
    }
  };
  showSound(options.sound);
  for (const button of switches) {
    button.addEventListener('click', () => {
      const on = button.dataset.sound === 'on';
      showSound(on);
      options.onSound(on);
    });
  }
  // Leave nothing focused, so the next Enter or Space is not taken by the Settings button. A
  // question asked on the way out keeps the focus on its answers.
  dialog.addEventListener('close', () => {
    if (document.activeElement === opener) opener.blur();
    options.onClose();
  });

  return {
    /** The button that opens the menu, to be shown once the town is drawn. */
    opener,
    get open() {
      return dialog.open;
    },
  };
}
