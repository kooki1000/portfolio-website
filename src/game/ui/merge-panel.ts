/* What is drawn in HTML around Lantern Merge: the score, the lantern that comes next, the news of
   a stamp and the end of a round. */
import atlasUrl from '../../assets/game/atlas.png?url';
import { TOWN } from '../data/town.ts';

/** `root` holds Lantern Merge's windows and nothing else. */
export function createMergePanel(root: HTMLElement) {
  const panel = root.querySelector<HTMLElement>('[data-merge]')!;
  const score = panel.querySelector<HTMLElement>('[data-score]')!;
  const best = panel.querySelector<HTMLElement>('[data-best]')!;
  const next = panel.querySelector<HTMLElement>('[data-next]')!;
  const seal = panel.querySelector<HTMLElement>('[data-seal]')!;
  const earned = root.querySelector<HTMLElement>('[data-earned]')!;
  const end = root.querySelector<HTMLElement>('[data-over]')!;
  const again = end.querySelector<HTMLButtonElement>('[data-again]')!;
  let news = 0;

  /** Show one of the lanterns' pictures, at twice its size. */
  function picture(size: number) {
    const [x, y, width, height] = TOWN.sprites[`merge${size}`];
    Object.assign(next.style, {
      width: `${width * 2}px`,
      height: `${height * 2}px`,
      backgroundImage: `url("${atlasUrl}")`,
      backgroundPosition: `${-x * 2}px ${-y * 2}px`,
      backgroundSize: '1024px auto',
    });
  }

  function quiet() {
    window.clearTimeout(news);
    earned.hidden = end.hidden = true;
  }

  return {
    show(stamped: boolean) {
      quiet();
      seal.classList.toggle('got', stamped);
      panel.hidden = false;
    },
    hide() {
      quiet();
      panel.hidden = true;
    },
    change(now: number, highest: number, coming: number) {
      score.textContent = String(now);
      best.textContent = String(highest);
      picture(coming);
    },
    /** Tell of the stamp for a few seconds. */
    stamp() {
      seal.classList.add('got');
      earned.hidden = false;
      window.clearTimeout(news);
      news = window.setTimeout(() => (earned.hidden = true), 4000);
    },
    over(now: number, highest: number) {
      end.querySelector('[data-final]')!.textContent = String(now);
      end.querySelector('[data-record]')!.textContent = String(highest);
      earned.hidden = true;
      end.hidden = false;
      again.focus({ preventScroll: true });
    },
    again() {
      end.hidden = true;
      again.blur();
    },
  };
}
