/* The settings menu: opened from the menu, closed by its button, Escape or a click outside. */
import type { Mode } from '../logic/day.ts';
import type { Levels, Volume } from '../logic/volume.ts';

export function createSettings(
  root: HTMLElement,
  options: {
    /** Called as the menu opens, to put the town at rest. */
    onOpen(): void;
    onTime(mode: Mode): void;
    /** Whether sound is on as the page opens. */
    sound: boolean;
    onSound(on: boolean): void;
    /** How high the music and the effects are turned as the page opens. */
    levels: Readonly<Levels>;
    /** Called as a slider moves. */
    onLevel(kind: Volume, level: number): void;
    /** Called as a slider is let go. */
    onLevelSet(kind: Volume): void;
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
  const outside = (event: MouseEvent) => {
    if (event.target !== dialog) return false;
    const box = dialog.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    return x < box.left || x > box.right || y < box.top || y > box.bottom;
  };
  // So does a press on the menu that is let go out there, as a slider may be, so the press must
  // have been out there as well.
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (event) => (pressedOutside = outside(event)));
  dialog.addEventListener('click', (event) => {
    if (pressedOutside && outside(event)) dialog.close();
  });
  dialog.querySelector('[data-start-over]')!.addEventListener('click', () => {
    dialog.close();
    options.onStartOver();
  });
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-mode]')) {
    button.addEventListener('click', () => options.onTime(button.dataset.mode as Mode));
  }
  const switches = [...dialog.querySelectorAll<HTMLButtonElement>('[data-sound]')];
  const sliders = [...dialog.querySelectorAll<HTMLInputElement>('[data-volume]')];
  const showSound = (on: boolean) => {
    for (const button of switches) {
      button.setAttribute('aria-pressed', String((button.dataset.sound === 'on') === on));
    }
    // With all sound off the sliders can still be set, but are dimmed.
    for (const slider of sliders) slider.toggleAttribute('data-off', !on);
  };
  showSound(options.sound);
  for (const button of switches) {
    button.addEventListener('click', () => {
      const on = button.dataset.sound === 'on';
      showSound(on);
      options.onSound(on);
    });
  }
  for (const slider of sliders) {
    const kind = slider.dataset.volume as Volume;
    const show = () => {
      // Read out as a share of the whole, and drawn filled up to there.
      const share = `${(Number(slider.value) / Number(slider.max)) * 100}%`;
      slider.setAttribute('aria-valuetext', share);
      slider.style.setProperty('--filled', share);
    };
    slider.value = String(options.levels[kind]);
    show();
    slider.addEventListener('input', () => {
      show();
      options.onLevel(kind, Number(slider.value));
    });
    slider.addEventListener('change', () => options.onLevelSet(kind));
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
