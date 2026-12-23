/* The pointer toward the next stamp, at the edge of the screen while its keeper is out of sight. */

/** How near the edge of the window a keeper may stand and still count as in sight. */
const IN_SIGHT = 60;

export function createHint(root: HTMLElement) {
  const button = root.querySelector<HTMLButtonElement>('[data-hint]')!;
  const arrow = button.querySelector<HTMLElement>('[data-arrow]')!;
  const text = button.querySelector<HTMLElement>('[data-hint-text]')!;
  const windows = ['.place', '.commands', '[data-minimap]'].map((selector) =>
    root.querySelector<HTMLElement>(selector)!,
  );

  const hide = () => {
    button.hidden = true;
  };

  return {
    button,
    hide,
    /** Point from the middle of the window toward (x, y), a place on the screen in CSS pixels. */
    point(x: number, y: number, label: string) {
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
      const cx = width / 2 + dx * reach;
      let cy = height / 2 + dy * reach;
      // Keep clear of the town's own windows.
      for (const element of windows) {
        const box = element.getBoundingClientRect();
        const covered =
          box.width > 0 &&
          cx + w / 2 > box.left &&
          cx - w / 2 < box.right &&
          cy + h / 2 > box.top &&
          cy - h / 2 < box.bottom;
        if (covered) cy = cy < height / 2 ? box.bottom + h / 2 + 8 : box.top - h / 2 - 8;
      }
      button.style.transform = `translate(${Math.round(cx - w / 2)}px, ${Math.round(cy - h / 2)}px)`;
      arrow.style.transform = `rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)`;
    },
  };
}
