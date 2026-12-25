/* What is drawn in HTML around Greedy Koi: the score, the turtle's mood, what just happened, the
   news of a stamp and the end of a round. */
import { KOI } from '../data/koi.ts';
import type { KoiNews, KoiState } from '../scenes/koi.ts';
import { setLine } from '../../lib/marks.ts';

interface Words {
  moods: string[];
  /** The next four have {n} for a number of koi. */
  bucket: string;
  tipped: string;
  kept: string;
  caught: string;
  start: string;
  earned: string;
  /** Has {goal} for the koi the stamp takes. */
  missed: string;
}

/** `all` holds Greedy Koi's windows and nothing else. */
export function createKoiPanel(all: HTMLElement) {
  const part = <T extends HTMLElement = HTMLElement>(name: string) =>
    all.querySelector<T>(`[data-koi-${name}]`)!;
  const words = JSON.parse(part('words').textContent!) as Words;
  const temper = part('temper');
  const seal = part('seal');
  const earned = part('earned');
  const end = part('over');
  const cast = part<HTMLButtonElement>('cast');
  const bank = part<HTMLButtonElement>('bank');
  const again = part<HTMLButtonElement>('again');
  const line = all.querySelector<HTMLElement>('.line')!;
  /** What the bottom window was last fitted to. */
  let fitted = '';
  let news = 0;
  let busy = true;
  let bucket = 0;
  let left = 0;
  /** What was last shown, to be written again in another language. */
  let shown: [KoiState, number, KoiNews | null] | undefined;

  const stamped = () => seal.classList.contains('got');
  const fill = (line: string, n: number) => line.replace('{n}', String(n));
  const write = (name: string, text: string | number) => setLine(part(name), String(text));
  /** Greyed, not disabled, so that a button keeps the keyboard's focus between casts. */
  const grey = () => {
    cast.setAttribute('aria-disabled', String(busy || left === 0));
    bank.setAttribute('aria-disabled', String(busy || bucket === 0));
  };

  function quiet() {
    window.clearTimeout(news);
    earned.hidden = end.hidden = true;
    earned.textContent = '';
  }

  function change(state: KoiState, best: number, happened: KoiNews | null) {
    shown = [state, best, happened];
    bucket = state.bucket;
    left = state.left;
    // Counted toward the stamp until there is one, then simply counted.
    write('banked', stamped() ? state.banked : `${state.banked} / ${KOI.goal}`);
    write('best', best);
    write('left', state.left);
    write('bucket', fill(words.bucket, state.bucket));
    part('bucket').toggleAttribute('data-empty', state.bucket === 0);
    write('mood', words.moods[state.mood]);
    temper.dataset.level = String(state.mood);
    temper.querySelectorAll('i').forEach((lamp, i) => {
      lamp.classList.toggle('lit', i <= state.mood);
    });
    write('news', happened ? fill(words[happened.kind], happened.count) : words.start);
    grey();
  }

  const short = () => write('missed', words.missed.replace('{goal}', String(KOI.goal)));

  return {
    cast,
    bank,
    again,
    /** Keep the bottom window clear of the pond, whose foot is this far down the screen. */
    fit(foot: number) {
      // Measured again only when the screen or the words in the window change.
      const now = `${foot} ${window.innerWidth} ${window.innerHeight} ${line.textContent}`;
      if (all.hidden || now === fitted) return;
      fitted = now;
      line.classList.remove('tight');
      // The window's outer ring is 4px wide.
      line.classList.toggle('tight', line.getBoundingClientRect().top - 4 < foot);
    },
    show(stamped: boolean) {
      quiet();
      seal.classList.toggle('got', stamped);
      // Nothing can be done until the round is ready.
      busy = true;
      grey();
      all.hidden = false;
    },
    hide() {
      quiet();
      all.hidden = true;
    },
    busy(now: boolean) {
      busy = now;
      grey();
    },
    change,
    /** Write it all again, in the page's new language. */
    reword() {
      Object.assign(words, JSON.parse(part('words').textContent!));
      if (shown) change(...shown);
      if (!earned.hidden) earned.textContent = words.earned;
      if (!end.hidden) short();
    },
    /** Tell of the stamp for a few seconds. */
    stamp() {
      seal.classList.add('got');
      earned.textContent = words.earned;
      earned.hidden = false;
      window.clearTimeout(news);
      news = window.setTimeout(() => (earned.hidden = true), 4000);
    },
    over(banked: number, best: number) {
      write('final', banked);
      write('record', best);
      short();
      part('missed').hidden = stamped();
      // News of a stamp won with the last bucket stays up, clear of this window.
      end.hidden = false;
      again.focus({ preventScroll: true });
    },
    closeOver() {
      end.hidden = true;
      again.blur();
    },
  };
}
