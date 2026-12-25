/* The festival's windows: the line along the bottom while the show runs, the card that closes it and
   the command that plays it again. */
import type { ShowKey } from '../data/festival.ts';
import { setLine } from '../../lib/marks.ts';

export function createFestivalPanel(
  root: HTMLElement,
  lines: Record<ShowKey | 'mergeSmall', string>,
  options: { onSkip(): void; onReplay(): void },
) {
  const bar = root.querySelector<HTMLElement>('[data-festival-bar]')!;
  const caption = bar.querySelector<HTMLElement>('[data-caption]')!;
  const skip = bar.querySelector<HTMLButtonElement>('[data-skip]')!;
  const card = root.querySelector<HTMLDialogElement>('[data-festival-card]')!;
  const found = card.querySelector<HTMLElement>('[data-found]')!;
  const replay = root.querySelector<HTMLButtonElement>('[data-replay]')!;

  /** The secrets found when the card came up. */
  let counted = 0;
  const tally = () => {
    const { some, none } = found.dataset;
    setLine(found, counted ? some!.replace('{got}', String(counted)) : none!);
  };

  skip.addEventListener('click', () => {
    skip.blur();
    options.onSkip();
  });
  replay.addEventListener('click', () => {
    replay.blur();
    options.onReplay();
  });
  card.querySelector('[data-stay]')!.addEventListener('click', () => card.close());
  // Leave nothing focused, so the next Enter or Space goes to the town.
  card.addEventListener('close', () => (document.activeElement as HTMLElement | null)?.blur());

  return {
    /** The Big Guest is fed: point out the way back to town. */
    waiting() {
      root.dataset.due = 'true';
    },
    begin() {
      delete root.dataset.due;
      root.dataset.festival = 'on';
      bar.hidden = false;
    },
    say(part: ShowKey | 'mergeSmall') {
      setLine(caption, lines[part]);
    },
    /** Put away the show and bring up the card, with the stamps won and the secrets found. */
    end(secrets: number, stamps: ReadonlySet<string>) {
      for (const stamp of card.querySelectorAll<HTMLElement>('[data-stamp]')) {
        stamp.classList.toggle('got', stamps.has(stamp.dataset.stamp!));
      }
      delete root.dataset.festival;
      bar.hidden = true;
      caption.textContent = '';
      counted = secrets;
      tally();
      card.showModal();
    },
    /** Write the card again, in the page's new language. The show's captions follow by themselves. */
    reword() {
      if (card.open) tally();
    },
    /** Offer to play the show again. */
    replayable(yes: boolean) {
      replay.hidden = !yes;
    },
  };
}
