/* What is drawn in HTML around the dumpling stall: the course and the lanterns, the cards, the bell,
   and the clear buttons laid over the picture, so that every place on it works with a click and from
   the keyboard. */
import { STALL } from '../data/stall.ts';
import type { CardKey, Step } from '../logic/stall.ts';
import { placeBox, type StallPlace, type StallResult, type StallState } from '../scenes/stall.ts';
import { plain, setLine } from '../../lib/marks.ts';

interface Words {
  /** Has {n} for the course and {total} for how many there are. */
  course: string;
  /** Has {n} for the rings left. */
  rings: string;
  tummy: string;
  pickOne: string;
  pickTwo: string;
  pickSpare: string;
  place: string;
  full1: string;
  full2: string;
  watch: string;
  trouble: string;
  missed: string;
  yawn: string;
  /** Has {n} for the lanterns earned. */
  filled: string;
  fed: string;
  /** The same, once the festival has been had. */
  fedAgain: string;
  /** The button that starts the festival, and what it reads once the show can only be replayed. */
  start: string;
  replay: string;
  guide: Record<'line' | 'pile' | 'card' | 'spot' | 'bell', string>;
}

export interface StallActions {
  place(card: CardKey): boolean;
  takeBack(card: CardKey): boolean;
  send(step: Step): boolean;
  point(card: CardKey | null, held: boolean): void;
  ring(): boolean;
  begin(course: number): void;
  /** Run the stall for a moment without using a ring. */
  rehearse(): void;
  /** Whether the first round's guide has been seen, and keep that it has. */
  guided(): boolean;
  guideDone(): void;
  /** Whether the festival has been had. */
  festive(): boolean;
}

const isStep = (place: StallPlace): place is Step =>
  place === 'cook' || place === 'steamer' || place === 'helper';

/** What the guide points at, in the picture's pixels: the line of work and the pile of dough. */
const LINE = { x: 8, y: 66, w: 140, h: 50 };
const PILE = { x: 38, y: 74, w: 30, h: 42 };
/** The card that the guide teaches with. */
const FIRST_CARD: CardKey = 'secondSteamer';

/** `all` holds the stall's windows and nothing else. */
export function createStallPanel(all: HTMLElement, actions: StallActions) {
  const part = <T extends HTMLElement = HTMLElement>(name: string) =>
    all.querySelector<T>(`[data-stall-${name}]`)!;
  const words = JSON.parse(part('words').textContent!) as Words;
  const line = all.querySelector<HTMLElement>('.line')!;
  const score = all.querySelector<HTMLElement>('.score')!;
  const buttons = (name: string) => [...all.querySelectorAll<HTMLButtonElement>(`[data-${name}]`)];
  const cards = buttons('card');
  const places = buttons('place');
  const ring = part<HTMLButtonElement>('ring');
  const next = part<HTMLButtonElement>('next');
  const again = part<HTMLButtonElement>('again');
  const festival = part<HTMLButtonElement>('festival');
  const guide = part('guide');
  const mark = part('mark');
  const onward = part<HTMLButtonElement>('onward');

  let state: StallState | null = null;
  let result: StallResult | null = null;
  /** The card waiting for its spot to be clicked. */
  let chosen: CardKey | null = null;
  /** Whether the spare helper is picked up. */
  let held = false;
  /**
   * How far the first round's guide has got: showing the line, then the pile, then the change to
   * make. 'off' once it is done, and for anyone who has seen it.
   */
  let lesson: 'off' | 'line' | 'pile' | 'change' = 'off';
  /** Where the picture was last laid. */
  let laid = { left: 0, top: 0, zoom: 1 };

  const write = (name: string, text: string) => {
    setLine(part(name), text);
  };
  const fill = (text: string, values: Record<string, number>) =>
    text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

  /** What the bottom window says when nothing else is being told. */
  function news() {
    if (!state) return '';
    const course = STALL.courses[state.course];
    if (result?.kind === 'filled') {
      const fed = state.lanterns.every((n) => n > 0);
      const full = actions.festive() ? words.fedAgain : words.fed;
      return `${fill(words.filled, { n: result.lanterns })}${fed ? ` ${full}` : ''}`;
    }
    if (result?.kind === 'yawn') return words.yawn;
    if (state.phase === 'running' || state.phase === 'ending') {
      return state.trouble && state.spare !== state.trouble ? words.trouble : words.watch;
    }
    if (chosen || held) return words.place;
    if (result?.kind === 'missed' && !state.placed.length) return words.missed;
    if (course.trouble) return words.pickSpare;
    if (result?.kind === 'missed') return words.missed;
    return course.picks === 1 ? words.pickOne : words.pickTwo;
  }

  /** The one thing the guide is pointing at now. */
  function step() {
    if (lesson !== 'change') return lesson === 'off' ? null : lesson;
    if (state!.placed.includes(FIRST_CARD)) return 'bell';
    return chosen ? 'spot' : 'card';
  }

  function endLesson() {
    if (lesson === 'off') return;
    lesson = 'off';
    actions.guideDone();
  }

  /** Where something of the picture is on the screen. */
  const onScreen = (box: { x: number; y: number; w: number; h: number }) => ({
    left: laid.left + box.x * laid.zoom,
    top: laid.top + box.y * laid.zoom,
    width: box.w * laid.zoom,
    height: box.h * laid.zoom,
  });

  /** Put the guide's words over what they are about, with a mark round it. */
  function point() {
    const now = state && step();
    guide.hidden = mark.hidden = !now;
    if (!now) return;
    const target =
      now === 'card'
        ? cards.find((card) => card.dataset.card === FIRST_CARD)!.getBoundingClientRect()
        : now === 'bell'
          ? ring.getBoundingClientRect()
          : onScreen(
              now === 'line' ? LINE : now === 'pile' ? PILE : placeBox(FIRST_CARD, state!.spare),
            );
    write('say', words.guide[now]);
    show(onward, now === 'line' || now === 'pile');
    // Not until the practice run is over, so that there is a pile to look at.
    onward.setAttribute('aria-disabled', String(state!.phase !== 'choosing'));
    Object.assign(mark.style, {
      left: `${target.left - 6}px`,
      top: `${target.top - 6}px`,
      width: `${target.width + 12}px`,
      height: `${target.height + 12}px`,
    });
    const middle = target.left + target.width / 2;
    const half = guide.offsetWidth / 2;
    const left = Math.min(window.innerWidth - half - 12, Math.max(half + 12, middle)) - half;
    guide.style.left = `${left}px`;
    guide.style.top = `${Math.max(8, target.top - guide.offsetHeight - 22)}px`;
    guide.style.setProperty('--arrow', `${middle - left}px`);
  }

  function show(button: HTMLElement, shown: boolean) {
    // Focus moves on rather than being lost with a button that goes.
    if (!shown && button === document.activeElement) button.blur();
    button.hidden = !shown;
  }

  function refresh() {
    if (!state) return;
    const course = STALL.courses[state.course];
    const choosing = state.phase === 'choosing';
    const over = result?.kind === 'filled' || result?.kind === 'yawn';
    // While the guide is up, only what it points at can be used.
    const taught = step();
    const fed = state.lanterns.every((n) => n > 0);

    write('course', fill(words.course, { n: state.course + 1, total: STALL.courses.length }));
    const bells = part('rings');
    bells.setAttribute('aria-label', plain(fill(words.rings, { n: state.rings })));
    bells
      .querySelectorAll('i')
      .forEach((bell, i) => bell.classList.toggle('used', i >= state!.rings));
    const earned = state.lanterns.reduce((sum, n) => sum + n, 0);
    write('lanterns', `${earned} / ${STALL.courses.length * STALL.rings}`);
    write('news', news());
    // The guide is saying it, so the window does not say it too.
    part('news').style.visibility = taught ? 'hidden' : '';

    for (const card of cards) {
      const key = card.dataset.card as CardKey;
      const placed = state.placed.includes(key);
      show(card, course.cards.includes(key) && !over);
      card.setAttribute('aria-pressed', String(placed || chosen === key));
      card.classList.toggle('placed', placed);
      card.setAttribute(
        'aria-disabled',
        String(!choosing || taught === 'line' || taught === 'pile'),
      );
    }

    show(ring, !over);
    ring.setAttribute('aria-disabled', String(!choosing || (!!taught && taught !== 'bell')));
    // Once every course has been filled, any of them can be played again, one after the other.
    const onward = !fed || state.course < STALL.courses.length - 1;
    show(next, result?.kind === 'filled' && onward);
    show(again, result?.kind === 'yawn' || (result?.kind === 'filled' && fed));
    write('festival', actions.festive() ? words.replay : words.start);
    show(festival, result?.kind === 'filled' && fed);
    lay();
  }

  /** Put the clear buttons where their places are in the picture. */
  function lay() {
    if (!state) return;
    const trouble = !!STALL.courses[state.course].trouble;
    const choosing = state.phase === 'choosing';
    const live = choosing || state.phase === 'running';
    for (const button of places) {
      const place = button.dataset.place as StallPlace;
      let shown: boolean;
      if (place === 'spare') shown = trouble && live && result?.kind !== 'filled';
      else if (isStep(place)) shown = held && live && place !== state.spare;
      else shown = choosing && (chosen === place || state.placed.includes(place));
      show(button, shown);
      if (!shown) continue;
      const box = placeBox(place, state.spare);
      const { left, top, zoom } = laid;
      button.style.transform = `translate(${left + box.x * zoom}px, ${top + box.y * zoom}px)`;
      button.style.width = `${box.w * zoom}px`;
      button.style.height = `${box.h * zoom}px`;
    }
    const spare = places.find((button) => button.dataset.place === 'spare')!;
    spare.setAttribute('aria-pressed', String(held));
    point();
  }

  function choose(card: CardKey | null, holding = false) {
    chosen = card;
    held = holding;
    actions.point(chosen, held);
    refresh();
  }

  function spotFor(place: StallPlace) {
    places.find((button) => button.dataset.place === place)?.focus({ preventScroll: true });
  }

  for (const card of cards) {
    card.addEventListener('click', () => {
      if (!state || card.getAttribute('aria-disabled') === 'true') return;
      const key = card.dataset.card as CardKey;
      const course = STALL.courses[state.course];
      if (state.placed.includes(key)) {
        chosen = null;
        actions.takeBack(key);
      } else if (state.placed.length >= course.picks) {
        choose(null);
        write('news', course.picks === 1 ? words.full1 : words.full2);
      } else {
        choose(chosen === key ? null : key);
        if (chosen) spotFor(chosen);
      }
    });
  }
  for (const button of places) {
    button.addEventListener('click', () => {
      if (!state) return;
      const place = button.dataset.place as StallPlace;
      if (place === 'spare') {
        choose(null, !held);
      } else if (isStep(place)) {
        held = false;
        actions.send(place);
        actions.point(null, false);
        refresh();
        spotFor('spare');
      } else if (state.placed.includes(place)) {
        actions.takeBack(place);
      } else if (chosen === place) {
        chosen = null;
        actions.place(place);
        // On to what comes next: another card while one may be picked, and the bell after that.
        const another =
          state.placed.length < STALL.courses[state.course].picks &&
          cards.find((card) => !card.hidden && card.getAttribute('aria-pressed') === 'false');
        (another || ring).focus({ preventScroll: true });
      }
    });
  }
  ring.addEventListener('click', () => {
    if (ring.getAttribute('aria-disabled') === 'true') return;
    endLesson();
    result = null;
    chosen = null;
    held = false;
    actions.point(null, false);
    actions.ring();
  });
  const begin = (course: number) => {
    result = null;
    chosen = null;
    held = false;
    actions.point(null, false);
    actions.begin(course);
    ring.focus({ preventScroll: true });
  };
  next.addEventListener('click', () => {
    const open = state!.lanterns.findIndex((n) => n === 0);
    begin(open >= 0 ? open : Math.min(state!.course + 1, STALL.courses.length - 1));
  });
  again.addEventListener('click', () => {
    // After a yawn, the same course. With all filled, the first that has a lantern still to give.
    if (result?.kind === 'yawn') begin(state!.course);
    else
      begin(
        Math.max(
          0,
          state!.lanterns.findIndex((n) => n < STALL.rings),
        ),
      );
  });

  onward.addEventListener('click', () => {
    if (onward.getAttribute('aria-disabled') === 'true') return;
    if (lesson === 'line') {
      lesson = 'pile';
      actions.rehearse();
    } else if (lesson === 'pile') {
      lesson = 'change';
      refresh();
      cards.find((card) => card.dataset.card === FIRST_CARD)!.focus({ preventScroll: true });
    }
  });
  part('skip').addEventListener('click', () => {
    endLesson();
    refresh();
    ring.focus({ preventScroll: true });
  });

  return {
    /** How much of the foot of the screen the bottom window covers, in CSS pixels. */
    covered: () => (all.hidden ? 0 : window.innerHeight - line.getBoundingClientRect().top + 8),
    /** How much of the right of the screen the score covers, when it is stacked on that side. */
    beside() {
      if (all.hidden) return 0;
      const { left } = score.getBoundingClientRect();
      return left > window.innerWidth / 2 ? window.innerWidth - left + 8 : 0;
    },
    laid(left: number, top: number, zoom: number) {
      if (left === laid.left && top === laid.top && zoom === laid.zoom) return;
      laid = { left, top, zoom };
      // The score window keeps to the room beside the picture.
      all.style.setProperty('--picture-left', `${left}px`);
      lay();
    },
    change(now: StallState) {
      const first = !state;
      state = now;
      // Only before the first course has ever been filled.
      if (first && now.course === 0 && now.lanterns[0] === 0 && !actions.guided()) lesson = 'line';
      if (now.phase === 'running' && result?.kind === 'missed') result = null;
      refresh();
      if (first && lesson === 'line') onward.focus({ preventScroll: true });
    },
    end(what: StallResult) {
      result = what;
      held = false;
      actions.point(null, false);
      refresh();
      if (what.kind === 'filled') {
        // Enter goes to the show the first time. After that it moves on to the next course, if there
        // is one.
        const fed = state!.lanterns.every((n) => n > 0);
        const show = fed && (!actions.festive() || next.hidden);
        (show ? festival : next).focus({ preventScroll: true });
      } else if (what.kind === 'yawn') {
        again.focus({ preventScroll: true });
      } else {
        ring.focus({ preventScroll: true });
      }
    },
    /** Write it all again, in the page's new language. */
    reword() {
      Object.assign(words, JSON.parse(part('words').textContent!));
      if (!all.hidden) refresh();
    },
    show() {
      state = result = null;
      chosen = null;
      held = false;
      lesson = 'off';
      all.hidden = false;
    },
    hide() {
      all.hidden = true;
    },
  };
}
