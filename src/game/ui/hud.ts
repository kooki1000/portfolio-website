/* The parts of the screen drawn in HTML over the town: name plates, the small map and the large one. */
import { TOWN } from '../data/town.ts';
import type { Point } from '../logic/collision.ts';

export interface Hud {
  /** Call once the town is drawn. */
  ready(): void;
  /** What the maps show: the whole town, as it now looks. */
  picture(town: HTMLCanvasElement): void;
  /** Call every frame with the canvas's scale, the top left of the view and the visitor. */
  update(zoom: number, scrollX: number, scrollY: number, hero: Point): void;
  /** Fill the slots for the games whose stamps the visitor has. */
  stamps(won: ReadonlySet<string>): void;
  /** Say how many secrets are found, once there is one. */
  secrets(found: number): void;
}

export function createHud(
  root: HTMLElement,
  options: {
    onJump(game: string): void;
    onOpen(): void;
    onStartOver(): void;
    /** Whether something else has the screen, so the map stays shut. */
    blocked(): boolean;
  },
): Hud {
  const plates = [...root.querySelectorAll<HTMLElement>('[data-plate]')];
  const plateLayer = root.querySelector<HTMLElement>('[data-plates]')!;
  const small = root.querySelector<HTMLButtonElement>('[data-minimap]')!;
  const smallCanvas = small.querySelector('canvas')!;
  const dialog = root.querySelector<HTMLDialogElement>('[data-map]')!;
  const largeCanvas = dialog.querySelector('canvas')!;
  const here = dialog.querySelector<HTMLElement>('[data-here]')!;
  const openers = [...root.querySelectorAll<HTMLButtonElement>('[data-open-map]')];
  const slots = root.querySelector<HTMLElement>('[data-slots]')!;
  const count = root.querySelector<HTMLElement>('[data-secrets]')!;
  const prompt = root.querySelector<HTMLElement>('[data-prompt]')!;
  let town: HTMLCanvasElement | null = null;
  let hero: Point = { x: TOWN.start[0], y: TOWN.start[1] };

  /** A shrunken copy of the whole town. */
  const paint = (canvas: HTMLCanvasElement) => {
    canvas.getContext('2d')!.drawImage(town!, 0, 0, canvas.width, canvas.height);
  };

  function open() {
    if (!town || dialog.open || options.blocked()) return;
    options.onOpen();
    paint(largeCanvas);
    here.style.left = `${(hero.x / TOWN.w) * 100}%`;
    here.style.top = `${(hero.y / TOWN.h) * 100}%`;
    dialog.showModal();
  }

  for (const button of openers) button.addEventListener('click', open);
  addEventListener('keydown', (event) => {
    if (event.code !== 'KeyM' || event.repeat || event.ctrlKey || event.metaKey || event.altKey)
      return;
    if (dialog.open) dialog.close();
    else open();
  });
  for (const pin of dialog.querySelectorAll<HTMLButtonElement>('[data-pin]')) {
    pin.addEventListener('click', () => {
      dialog.close();
      options.onJump(pin.dataset.pin!);
    });
  }
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-start-over]')!.addEventListener('click', () => {
    dialog.close();
    options.onStartOver();
  });
  // Leave nothing focused, so the next Enter or Space is not taken by the Map button. A question
  // asked on the way out keeps the focus on its answers.
  dialog.addEventListener('close', () => {
    if (openers.includes(document.activeElement as HTMLButtonElement)) {
      (document.activeElement as HTMLElement).blur();
    }
  });

  let dot = '';

  return {
    ready() {
      for (const element of [plateLayer, small, slots, ...openers]) element.hidden = false;
    },

    picture(next) {
      town = next;
      // Paint the small map again, though its dot has not moved.
      dot = '';
    },

    stamps(won) {
      for (const slot of slots.querySelectorAll<HTMLElement>('[data-slot]')) {
        slot.classList.toggle('got', won.has(slot.dataset.slot!));
      }
      slots.setAttribute('aria-label', slots.dataset.label!.replace('{got}', String(won.size)));
    },

    secrets(found) {
      const text = count.dataset.label!.replace('{got}', String(found));
      if (count.textContent !== text) count.textContent = text;
      count.hidden = !found;
    },

    update(zoom, scrollX, scrollY, at) {
      hero = at;
      for (const plate of plates) {
        const x = Math.round((Number(plate.dataset.x) - scrollX) * zoom);
        const y = Math.round((Number(plate.dataset.y) - scrollY) * zoom);
        plate.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      }
      // A name plate under the prompt is put away while the prompt shows.
      const cover = prompt.hidden ? null : prompt.getBoundingClientRect();
      for (const plate of plates) {
        const box = cover && plate.getBoundingClientRect();
        const covered =
          !!box &&
          box.left < cover.right &&
          box.right > cover.left &&
          box.top < cover.bottom &&
          box.bottom > cover.top;
        plate.style.visibility = covered ? 'hidden' : '';
      }
      // Redraw the small map only when its dot moves.
      const k = smallCanvas.width / TOWN.w;
      const [x, y] = [Math.round(at.x * k), Math.round(at.y * k)];
      if (!town || dot === `${x},${y}`) return;
      dot = `${x},${y}`;
      paint(smallCanvas);
      const context = smallCanvas.getContext('2d')!;
      context.fillStyle = '#fff';
      context.fillRect(x - 5, y - 5, 10, 10);
      context.fillStyle = '#e8486c';
      context.fillRect(x - 3, y - 3, 6, 6);
    },
  };
}
