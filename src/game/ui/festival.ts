/* The festival's windows: the line along the bottom while the show runs, the card that closes it and
   the command that plays it again. */
import type { ShowKey } from '../data/festival.ts';

export function createFestivalPanel(
  root: HTMLElement,
  lines: Record<ShowKey, string>,
  options: { onSkip(): void; onReplay(): void },
) {
  const bar = root.querySelector<HTMLElement>('[data-festival-bar]')!;
  const caption = bar.querySelector<HTMLElement>('[data-caption]')!;
  const skip = bar.querySelector<HTMLButtonElement>('[data-skip]')!;
  const card = root.querySelector<HTMLDialogElement>('[data-festival-card]')!;
  const found = card.querySelector<HTMLElement>('[data-found]')!;
  const replay = root.querySelector<HTMLButtonElement>('[data-replay]')!;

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
    /** The last stamp is in: point out the way back to town. */
    waiting() {
      root.dataset.due = 'true';
    },
    begin() {
      delete root.dataset.due;
      root.dataset.festival = 'on';
      bar.hidden = false;
    },
    say(part: ShowKey) {
      if (caption.textContent !== lines[part]) caption.textContent = lines[part];
    },
    /** Put away the show and bring up the card, with how many secrets have been found. */
    end(secrets: number) {
      delete root.dataset.festival;
      bar.hidden = true;
      caption.textContent = '';
      found.textContent = secrets
        ? found.dataset.some!.replace('{got}', String(secrets))
        : found.dataset.none!;
      card.showModal();
    },
    /** Offer to play the show again. */
    replayable(yes: boolean) {
      replay.hidden = !yes;
    },
  };
}
