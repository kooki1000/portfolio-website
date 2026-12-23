/* What is drawn in HTML around the dumpling stall: the course and the lanterns, the cards, the bell,
   and the clear buttons laid over the picture, so that every place on it works with a click and from
   the keyboard. */
import { STALL } from '../data/stall.ts';
import type { CardKey, Step } from '../logic/stall.ts';
import { placeBox, type StallPlace, type StallResult, type StallState } from '../scenes/stall.ts';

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
}

export interface StallActions {
  place(card: CardKey): boolean;
  takeBack(card: CardKey): boolean;
  send(step: Step): boolean;
  point(card: CardKey | null, held: boolean): void;
  ring(): boolean;
  begin(course: number): void;
  settle(): void;
}

const isStep = (place: StallPlace): place is Step =>
  place === 'cook' || place === 'steamer' || place === 'helper';

/** `all` holds the stall's windows and nothing else. */
export function createStallPanel(all: HTMLElement, actions: StallActions) {
  const part = <T extends HTMLElement = HTMLElement>(name: string) =>
    all.querySelector<T>(`[data-stall-${name}]`)!;
  const words = JSON.parse(part('words').textContent!) as Words;
  const line = all.querySelector<HTMLElement>('.line')!;
  const buttons = (name: string) => [...all.querySelectorAll<HTMLButtonElement>(`[data-${name}]`)];
  const cards = buttons('card');
  const places = buttons('place');
  const ring = part<HTMLButtonElement>('ring');
  const next = part<HTMLButtonElement>('next');
  const again = part<HTMLButtonElement>('again');
  const festival = part<HTMLButtonElement>('festival');

  let state: StallState | null = null;
  let result: StallResult | null = null;
  /** The card waiting for its spot to be clicked. */
  let chosen: CardKey | null = null;
  /** Whether the spare helper is picked up. */
  let held = false;
  /** Where the picture was last laid. */
  let laid = { left: 0, top: 0, zoom: 1 };

  const write = (name: string, text: string) => {
    const element = part(name);
    if (element.textContent !== text) element.textContent = text;
  };
  const fill = (text: string, values: Record<string, number>) =>
    text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

  /** What the bottom window says when nothing else is being told. */
  function news() {
    if (!state) return '';
    const course = STALL.courses[state.course];
    if (result?.kind === 'filled') {
      const fed = state.lanterns.every((n) => n > 0);
      return `${fill(words.filled, { n: result.lanterns })}${fed ? ` ${words.fed}` : ''}`;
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
    const fed = state.lanterns.every((n) => n > 0);

    write('course', fill(words.course, { n: state.course + 1, total: STALL.courses.length }));
    const bells = part('rings');
    bells.setAttribute('aria-label', fill(words.rings, { n: state.rings }));
    bells
      .querySelectorAll('i')
      .forEach((bell, i) => bell.classList.toggle('used', i >= state!.rings));
    const earned = state.lanterns.reduce((sum, n) => sum + n, 0);
    write('lanterns', `${earned} / ${STALL.courses.length * STALL.rings}`);
    write('news', news());

    for (const card of cards) {
      const key = card.dataset.card as CardKey;
      const placed = state.placed.includes(key);
      show(card, course.cards.includes(key) && !over);
      card.setAttribute('aria-pressed', String(placed || chosen === key));
      card.classList.toggle('placed', placed);
      card.setAttribute('aria-disabled', String(!choosing));
    }

    show(ring, !over);
    ring.setAttribute('aria-disabled', String(!choosing));
    show(next, result?.kind === 'filled' && !fed);
    show(again, result?.kind === 'yawn' || (result?.kind === 'filled' && fed));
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
      if (!state || state.phase !== 'choosing') return;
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
      }
    });
  }
  ring.addEventListener('click', () => {
    if (ring.getAttribute('aria-disabled') === 'true') return;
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

  return {
    /** How much of the foot of the screen the bottom window covers, in CSS pixels. */
    covered: () => (all.hidden ? 0 : window.innerHeight - line.getBoundingClientRect().top + 10),
    laid(left: number, top: number, zoom: number) {
      if (left === laid.left && top === laid.top && zoom === laid.zoom) return;
      laid = { left, top, zoom };
      // The score window keeps to the room beside the picture.
      all.style.setProperty('--picture-left', `${left}px`);
      lay();
    },
    change(now: StallState) {
      state = now;
      if (now.phase === 'running' && result?.kind === 'missed') result = null;
      refresh();
    },
    end(what: StallResult) {
      result = what;
      held = false;
      actions.point(null, false);
      refresh();
      if (what.kind === 'filled') {
        const fed = state!.lanterns.every((n) => n > 0);
        (fed ? festival : next).focus({ preventScroll: true });
      } else if (what.kind === 'yawn') {
        again.focus({ preventScroll: true });
      } else {
        ring.focus({ preventScroll: true });
      }
    },
    show() {
      state = result = null;
      chosen = null;
      held = false;
      all.hidden = false;
    },
    hide() {
      all.hidden = true;
    },
  };
}
