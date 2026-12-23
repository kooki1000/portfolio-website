/* What is drawn in HTML around One-Spark Fireworks: the count, the news of a stamp and the end of a
   round. */
import { SPARK } from '../data/spark.ts';
import { setLine } from '../../lib/marks.ts';

/** `panel` holds One-Spark Fireworks' windows and nothing else. */
export function createSparkPanel(panel: HTMLElement) {
  const find = (part: string) => panel.querySelector<HTMLElement>(`[data-spark-${part}]`)!;
  const score = find('score');
  const earned = find('earned');
  const end = find('over');
  const again = end.querySelector<HTMLButtonElement>('[data-again]')!;
  // The town's own menu, which the sky keeps clear of.
  const menu = panel.closest('[data-game]')!.querySelector<HTMLElement>('.commands')!;
  const { earnedWords, resultWords, shortWords } = panel.dataset;
  let news = 0;

  function quiet() {
    window.clearTimeout(news);
    earned.hidden = end.hidden = true;
  }

  /** A window's box on the screen, in art pixels, given how wide one is drawn. */
  function box(element: HTMLElement, zoom: number) {
    const { left, top, right, bottom } = element.getBoundingClientRect();
    return { left: left / zoom, top: top / zoom, right: right / zoom, bottom: bottom / zoom };
  }

  return {
    show(stamped: boolean) {
      quiet();
      find('seal').classList.toggle('got', stamped);
      panel.hidden = false;
    },
    hide() {
      quiet();
      panel.hidden = true;
    },
    /** The windows the sky must stay clear of. */
    windows: (zoom: number) => ({ score: box(score, zoom), menu: box(menu, zoom) }),
    change(lit: number, highest: number) {
      find('lit').textContent = String(lit);
      find('best').textContent = String(highest);
    },
    /** Tell of the stamp for a few seconds. */
    stamp() {
      find('seal').classList.add('got');
      earned.textContent = earnedWords!;
      earned.hidden = false;
      window.clearTimeout(news);
      news = window.setTimeout(() => (earned.hidden = true), 4000);
    },
    over(lit: number, stamped: boolean) {
      setLine(
        find('result'),
        resultWords!.replace('{lit}', String(lit)).replace('{total}', String(SPARK.shells)),
      );
      // How far off the stamp was, for those still without it.
      setLine(
        find('short'),
        stamped ? '' : shortWords!.replace('{short}', String(SPARK.goal - lit)),
      );
      earned.hidden = true;
      end.hidden = false;
      again.focus({ preventScroll: true });
    },
    again() {
      quiet();
      again.blur();
    },
  };
}
