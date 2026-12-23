/* The pointer toward the next stamp, at the edge of the screen while its keeper is out of sight. */
import { clearOfBoxes, type Box } from '../logic/view.ts';

/** How near the edge of the window a keeper may stand and still count as in sight. */
const IN_SIGHT = 60;

export function createHint(root: HTMLElement) {
  const button = root.querySelector<HTMLButtonElement>('[data-hint]')!;
  const arrow = button.querySelector<HTMLElement>('[data-arrow]')!;
  const text = button.querySelector<HTMLElement>('[data-hint-text]')!;
  // The town's own windows, and what is offered underfoot.
  const inTheWay = ['.place', '.commands', '[data-minimap]', '[data-prompt]'].map((selector) =>
    root.querySelector<HTMLElement>(selector)!,
  );

  const hide = () => {
    button.hidden = true;
  };

  return {
    button,
    hide,
    /**
     * Point from the middle of the window toward (x, y), a place on the screen in CSS pixels, keeping
     * off what is in `also` as well as the windows.
     */
    point(x: number, y: number, label: string, also: readonly Box[]) {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (x > IN_SIGHT && x < width - IN_SIGHT && y > IN_SIGHT && y < height - IN_SIGHT) {
        hide();
        return;
      }
      if (text.textContent !== label) text.textContent = label;
      button.hidden = false;
      const w = button.offsetWidth;
      const h = button.offsetHeight;
      const dx = x - width / 2;
      const dy = y - height / 2;
      // Where the line toward the keeper leaves a frame a little inside the window.
      const reach = Math.min(
        (width / 2 - w / 2 - 16) / Math.abs(dx || 1),
        (height / 2 - h / 2 - 16) / Math.abs(dy || 1),
      );
      const at = clearOfBoxes(
        { x: width / 2 + dx * reach, y: height / 2 + dy * reach },
        { width: w, height: h },
        [
          // What is put away has no width.
          ...inTheWay.map((element) => element.getBoundingClientRect()).filter((box) => box.width),
          ...also,
        ],
        { width, height },
      );
      if (!at) {
        hide();
        return;
      }
      button.style.transform = `translate(${Math.round(at.x - w / 2)}px, ${Math.round(at.y - h / 2)}px)`;
      arrow.style.transform = `rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)`;
    },
  };
}
