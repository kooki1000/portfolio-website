/* The opening's two bars: the count, the caption and the ways past it. */
import { OPENING, type SceneKey } from '../data/opening.ts';
import { setLine } from '../../lib/marks.ts';

export function createOpeningPanel(
  root: HTMLElement,
  captions: Record<SceneKey, string>,
  options: { onSkip(): void; onNext(): void },
) {
  const layer = root.querySelector<HTMLElement>('[data-opening]')!;
  const count = layer.querySelector<HTMLElement>('[data-scene-count]')!;
  const caption = layer.querySelector<HTMLElement>('[data-scene-caption]')!;
  const skip = layer.querySelector<HTMLButtonElement>('[data-scene-skip]')!;
  const foot = layer.querySelector<HTMLElement>('[data-scene-foot]')!;

  skip.addEventListener('click', () => {
    skip.blur();
    options.onSkip();
  });
  // The whole foot goes on, like the picture above it. The ▼ is the button for the keyboard.
  foot.addEventListener('click', () => {
    (document.activeElement as HTMLElement | null)?.blur();
    options.onNext();
  });

  return {
    begin() {
      root.dataset.opening = 'on';
      layer.hidden = false;
    },
    say(scene: SceneKey) {
      if (caption.textContent === captions[scene]) return;
      setLine(caption, captions[scene]);
      const number = OPENING.findIndex(({ key }) => key === scene) + 1;
      count.textContent = `${number} / ${OPENING.length}`;
    },
    end() {
      delete root.dataset.opening;
      layer.hidden = true;
      caption.textContent = '';
      (document.activeElement as HTMLElement | null)?.blur();
    },
  };
}
