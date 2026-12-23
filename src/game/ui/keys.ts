import type { Keys } from '../logic/walker.ts';

const CODES: Record<string, keyof Keys> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

/** Which way a key points, if it is a walking key. */
export const directionOf = (code: string) => (CODES[code] === 'run' ? undefined : CODES[code]);

/** Follows which walking keys are held. Keys go by their place on the keyboard, so any layout works. */
export function heldKeys() {
  const held = new Set<string>();
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !(event.code in CODES)) return;
    // Stop the arrow keys scrolling the page or an open dialog.
    if (!document.querySelector('dialog[open]')) event.preventDefault();
    held.add(event.code);
  });
  addEventListener('keyup', (event) => held.delete(event.code));
  // A key let go while another window has focus is never heard of.
  addEventListener('blur', () => held.clear());

  return {
    current(): Keys {
      const keys = { up: false, down: false, left: false, right: false, run: false };
      for (const code of held) keys[CODES[code]] = true;
      return keys;
    },
    clear: () => held.clear(),
  };
}
