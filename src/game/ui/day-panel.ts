/* What the screen says about the day: the part of it, the time command and the news of dusk. */
import type { Mode, Part } from '../logic/day.ts';

export interface DayWords {
  parts: Record<Part, string>;
  /** What the time command reads in each mode. */
  time: Record<Mode, string>;
}

export function createDayPanel(root: HTMLElement, words: DayWords) {
  const part = root.querySelector<HTMLElement>('[data-part]')!;
  const time = root.querySelector<HTMLButtonElement>('[data-time]')!;
  const news = root.querySelector<HTMLElement>('[data-news]')!;
  let timer = 0;
  const hush = () => {
    news.hidden = true;
  };

  const write = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  return {
    time,
    /** Take back the news, as when the visitor changes the time themselves. */
    hush,
    show(now: Part, mode: Mode) {
      write(part, words.parts[now]);
      write(time, words.time[mode]);
      time.hidden = false;
    },
    /** Say something for a few seconds. */
    tell(message: string) {
      news.textContent = message;
      news.hidden = false;
      window.clearTimeout(timer);
      timer = window.setTimeout(hush, 4000);
    },
  };
}
