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
      ...script!.choices!.map(({ label, lines, action }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cmd';
        setLine(button, label);
        button.addEventListener('focus', () => (cursor = button));
        button.addEventListener('click', () => {
          close();
          if (lines.length) say({ lines });
          if (action) options.act(action);
        });
        return button;
      }),
    );
    choice.hidden = false;
    (choice.firstElementChild as HTMLElement).focus({ preventScroll: true });
  }

  function close() {
    talk = script = cursor = null;
    box.hidden = choice.hidden = true;
    choice.replaceChildren();
    said.textContent = '';
    delete root.dataset.talking;
    const then = done;
    done = null;
    then?.();
  }

  /** `then` is called once this talk is over, however it ends. */
  function say(next: Script, then?: () => void) {
    close();
    done = then ?? null;
    script = next;
    talk = new Talk(next.lines, { asks: !!next.choices, instant: options.instant() });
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

  return {
    say,
    advance,
    close,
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
