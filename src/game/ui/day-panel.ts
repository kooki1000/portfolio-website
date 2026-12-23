/* What the screen says about the day: the part of it, the time chosen and the news of dusk. */
import type { Mode, Part } from '../logic/day.ts';
import { setLine } from '../../lib/marks.ts';

export interface DayWords {
  parts: Record<Part, string>;
}

export function createDayPanel(root: HTMLElement, words: DayWords) {
  const part = root.querySelector<HTMLElement>('[data-part]')!;
  const modes = [...root.querySelectorAll<HTMLButtonElement>('[data-mode]')];
  const news = root.querySelector<HTMLElement>('[data-news]')!;
  let timer = 0;
  const hush = () => {
    news.hidden = true;
  };

  const write = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  return {
    /** Take back the news, as when the visitor changes the time themselves. */
    hush,
    show(now: Part, mode: Mode) {
      write(part, words.parts[now]);
      for (const button of modes) {
        const pressed = String(button.dataset.mode === mode);
        if (button.getAttribute('aria-pressed') !== pressed) {
          button.setAttribute('aria-pressed', pressed);
        }
      }
    },
    /** Say something for a few seconds. */
    tell(message: string) {
      setLine(news, message);
      news.hidden = false;
      window.clearTimeout(timer);
      timer = window.setTimeout(hush, 4000);
    },
  };
}
