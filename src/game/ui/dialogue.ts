/* The message box along the bottom, the choice above it and the "Talk" or "Check" prompt. */
import type { Action, Script } from '../logic/script.ts';
import { Talk } from '../logic/talk.ts';
import { plain, setLine } from '../../lib/marks.ts';

export function createDialogue(
  root: HTMLElement,
  options: {
    instant(): boolean;
    act(action: Action): void;
    /** A new line has begun. */
    spoke(): void;
  },
) {
  const box = root.querySelector<HTMLButtonElement>('[data-message]')!;
  const typed = box.querySelector<HTMLElement>('[data-typed]')!;
  const more = box.querySelector<HTMLElement>('[data-more]')!;
  const choice = root.querySelector<HTMLElement>('[data-choice]')!;
  // Screen readers hear each line whole, not letter by letter.
  const said = root.querySelector<HTMLElement>('[data-said]')!;
  let talk: Talk | null = null;
  let script: Script | null = null;
  /** Writes the script again, in whatever language the page is in by then. */
  let write: (() => Script) | null = null;
  let done: (() => void) | null = null;
  /** The answer the cursor was last on. */
  let cursor: HTMLElement | null = null;

  function show() {
    if (!talk) return;
    setLine(typed, talk.shown);
    more.hidden = !talk.typed || talk.choosing;
    if (talk.choosing && talk.typed && choice.hidden) offer();
  }

  function offer() {
    choice.replaceChildren(
      ...script!.choices!.map(({ label }, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cmd';
        setLine(button, label);
        button.addEventListener('focus', () => (cursor = button));
        button.addEventListener('click', () => {
          const { lines, action } = script!.choices![i];
          const again = write!;
          close();
          if (lines.length) say(() => ({ lines: again().choices![i].lines }));
          if (action) options.act(action);
        });
        return button;
      }),
    );
    choice.hidden = false;
    (choice.firstElementChild as HTMLElement).focus({ preventScroll: true });
  }

  function close() {
    talk = script = write = cursor = null;
    box.hidden = choice.hidden = true;
    choice.replaceChildren();
    said.textContent = '';
    delete root.dataset.talking;
    const then = done;
    done = null;
    then?.();
  }

  /**
   * `next` writes what is said, and is asked again if the language changes meanwhile. `then` is
   * called once this talk is over, however it ends.
   */
  function say(next: () => Script, then?: () => void) {
    close();
    done = then ?? null;
    write = next;
    script = next();
    talk = new Talk(script.lines, { asks: !!script.choices, instant: options.instant() });
    box.hidden = false;
    root.dataset.talking = 'true';
    said.textContent = plain(talk.line);
    options.spoke();
    show();
  }

  function advance() {
    if (!talk) return;
    const line = talk.line;
    if (!talk.advance()) {
      close();
      return;
    }
    if (talk.line !== line) {
      said.textContent = plain(talk.line);
      options.spoke();
    }
    show();
  }

  box.addEventListener('click', advance);

  /** Carry on with what is being said, in the page's new language. */
  function reword() {
    if (!talk) return;
    script = write!();
    talk.reword(script.lines);
    said.textContent = plain(talk.line);
    // The buttons stay, so that the cursor stays on the one it was on.
    [...choice.children].forEach((button, i) => setLine(button, script!.choices![i].label));
    show();
  }

  return {
    say,
    advance,
    close,
    reword,
    get open() {
      return talk !== null;
    },
    /** Whether a choice is on screen. */
    get choosing() {
      return !choice.hidden;
    },
    /** Whether a press would show more of what is being said. */
    get unfinished() {
      return talk !== null && (!talk.typed || talk.hasMore);
    },
    /** Whether the cursor is on one of the choices. */
    get pointed() {
      return choice.contains(document.activeElement);
    },
    /** Put the cursor back on the answer it was on, or the first, if there are answers. */
    refocus() {
      if (choice.hidden) return;
      (cursor ?? (choice.firstElementChild as HTMLElement)).focus({ preventScroll: true });
    },
    /** Move the cursor up or down the choices. */
    move(by: number) {
      const all = [...choice.children] as HTMLElement[];
      const at = all.indexOf(document.activeElement as HTMLElement);
      all[(at + by + all.length) % all.length]?.focus({ preventScroll: true });
    },
    update(milliseconds: number) {
      if (!talk || talk.typed) return;
      talk.tick(milliseconds);
      show();
    },
  };
}
