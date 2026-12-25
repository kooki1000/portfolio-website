/* What is drawn in HTML around Wish Lanterns: the score, the tags and lanterns, the news of a stamp
   and the end of a round. */
import { WISH } from '../data/wish.ts';
import { setLine } from '../../lib/marks.ts';

/** `root` holds Wish Lanterns' windows and nothing else. */
export function createWishPanel(root: HTMLElement) {
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-wish-${name}]`)!;
  const panel = part('panel');
  const earned = part('earned');
  const end = part('over');
  const seal = part('seal');
  const again = part('again') as HTMLButtonElement;
  let news = 0;
  /** How the last round ended. */
  let ended: [all: boolean, stamped: boolean] = [false, false];

  function result() {
    const [all, stamped] = ended;
    setLine(part('result'), all ? root.dataset.all! : root.dataset.overText!);
    setLine(part('hint'), stamped ? '' : root.dataset.goal!);
  }

  function quiet() {
    window.clearTimeout(news);
    earned.hidden = end.hidden = true;
  }

  /** Tags are counted toward the stamp until there is one, then simply counted. */
  function tags(caught: number, stamped: boolean) {
    part('tags').textContent = stamped ? String(caught) : `${caught} / ${WISH.goal}`;
  }

  return {
    again,
    show(stamped: boolean) {
      quiet();
      seal.classList.toggle('got', stamped);
      panel.hidden = false;
    },
    hide() {
      quiet();
      panel.hidden = true;
    },
    change(score: number, best: number, caught: number, left: number, stamped: boolean) {
      part('score').textContent = String(score);
      part('best').textContent = String(best);
      part('left').textContent = String(left);
      tags(caught, stamped);
    },
    /** Tell of the stamp for a few seconds. */
    stamp(caught: number) {
      seal.classList.add('got');
      tags(caught, true);
      earned.hidden = false;
      window.clearTimeout(news);
      news = window.setTimeout(() => (earned.hidden = true), 4000);
    },
    over(score: number, best: number, all: boolean, stamped: boolean) {
      ended = [all, stamped];
      result();
      part('final').textContent = String(score);
      part('record').textContent = String(best);
      earned.hidden = true;
      end.hidden = false;
      again.focus({ preventScroll: true });
    },
    /** Write it all again, in the page's new language. */
    reword() {
      if (!end.hidden) result();
    },
    playAgain() {
      end.hidden = true;
      again.blur();
    },
  };
}
