/* The parts of the screen drawn in HTML over the town: name plates, the small map and the large one. */
import { TOWN } from '../data/town.ts';
import type { Point } from '../logic/collision.ts';

export interface Hud {
  /** Call once the town's picture is ready. */
  ready(town: HTMLCanvasElement): void;
  /** Call every frame with the canvas's scale, the top left of the view and the visitor. */
  update(zoom: number, scrollX: number, scrollY: number, hero: Point): void;
}

export function createHud(
  root: HTMLElement,
  options: { onJump(game: string): void; onOpen(): void },
): Hud {
  const plates = [...root.querySelectorAll<HTMLElement>('[data-plate]')];
  const plateLayer = root.querySelector<HTMLElement>('[data-plates]')!;
  const small = root.querySelector<HTMLButtonElement>('[data-minimap]')!;
  const smallCanvas = small.querySelector('canvas')!;
  const dialog = root.querySelector<HTMLDialogElement>('[data-map]')!;
  const largeCanvas = dialog.querySelector('canvas')!;
  const here = dialog.querySelector<HTMLElement>('[data-here]')!;
  const openers = [...root.querySelectorAll<HTMLButtonElement>('[data-open-map]')];
  let town: HTMLCanvasElement | null = null;
  let hero: Point = { x: TOWN.start[0], y: TOWN.start[1] };

  /** A shrunken copy of the whole town. */
  const paint = (canvas: HTMLCanvasElement) => {
    canvas.getContext('2d')!.drawImage(town!, 0, 0, canvas.width, canvas.height);
  };

  function open() {
    if (!town || dialog.open) return;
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
  // Leave nothing focused, so the next Enter or Space is not taken by the Map button.
  dialog.addEventListener('close', () => (document.activeElement as HTMLElement | null)?.blur());

  let dot = '';

  return {
    ready(picture) {
      town = picture;
      for (const element of [plateLayer, small, ...openers]) element.hidden = false;
    },

    update(zoom, scrollX, scrollY, at) {
      hero = at;
      for (const plate of plates) {
        const x = Math.round((Number(plate.dataset.x) - scrollX) * zoom);
        const y = Math.round((Number(plate.dataset.y) - scrollY) * zoom);
        plate.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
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
