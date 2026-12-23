/* When the lantern festival begins, what part of its show is on and where the view looks. */
import { FESTIVAL, type ShowKey } from '../data/festival.ts';
import type { Point } from './collision.ts';
import type { Mode } from './day.ts';

/** The parts of one show, in order. */
export type Show = readonly (typeof FESTIVAL.show)[number][];

/** The show a visitor gets: it always begins and ends, and each game they have played adds its part. */
export const showFor = (played: (game: string) => boolean): Show =>
  FESTIVAL.show.filter(({ key }) => key === 'begin' || key === 'finale' || played(key));

const secondsOf = (show: Show) => show.reduce((sum, part) => sum + part.seconds, 0);

/** How long the show takes with every part in it, in seconds. */
export const SHOW_SECONDS = secondsOf(FESTIVAL.show);

/** The second of the show at which a part begins, or never for one that is not in it. */
export function startOf(key: ShowKey, show: Show = FESTIVAL.show) {
  let start = 0;
  for (const part of show) {
    if (part.key === key) return start;
    start += part.seconds;
  }
  return Infinity;
}

/** The part of the show that is on at `time`, and how far into it that is. */
export function partAtSecond(time: number, show: Show = FESTIVAL.show) {
  // The parts' lengths are added up as startOf() does, so that the two agree to the last fraction.
  let start = 0;
  let index = 0;
  while (index < show.length - 1 && time >= start + show[index].seconds) {
    start += show[index].seconds;
    index++;
  }
  return { index, key: show[index].key, into: time - start };
}

const between = (from: Point, to: Point, k: number): Point => {
  const t = Math.min(1, Math.max(0, k));
  const eased = t * t * (3 - 2 * t);
  return { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
};

/** Where the view is centred at this second of the show. `calm` cuts from place to place. */
export function viewAt(
  time: number,
  visitor: Point,
  calm: boolean,
  show: Show = FESTIVAL.show,
): Point {
  const { index, into } = partAtSecond(time, show);
  // The view sets out from the visitor.
  const place = (i: number): Point => {
    if (i < 0) return visitor;
    const [x, y] = show[i].at;
    return { x, y };
  };
  return calm ? place(index) : between(place(index - 1), place(index), into / FESTIVAL.glide);
}

export class Festival {
  /** Whether the visitor has had the show, after which the town stays dressed for it. */
  seen: boolean;
  /** Seconds into the show while it runs. */
  time: number | null = null;
  /** The parts of the show that is running, or of the last one. */
  parts: Show = FESTIVAL.show;
  /** The time of day the visitor had chosen, while the show has its night. */
  choice: Mode | null = null;
  private waited = 0;
  /** Seconds since a show ended, for the view's way back to the visitor. */
  private since = Infinity;
  private looked: Point = { x: 0, y: 0 };

  constructor(seen = false) {
    this.seen = seen;
  }

  get running() {
    return this.time !== null;
  }

  /** Whether the town is dressed for the festival. */
  get on() {
    return this.seen || this.running;
  }

  /**
   * Call while the show is still to come. `ready` says that the Big Guest is fed and the town is in
   * view with nothing else going on. True once that has been so for long enough to begin.
   */
  due(seconds: number, ready: boolean) {
    if (this.seen || this.running) return false;
    this.waited = ready ? this.waited + seconds : 0;
    return this.waited >= FESTIVAL.wait;
  }

  /** Begin the show, for the first time or again, holding on to the visitor's choice of time. */
  start(choice: Mode, parts: Show = FESTIVAL.show) {
    this.choice = choice;
    this.parts = parts;
    this.time = 0;
    this.waited = 0;
  }

  /** Move the show on. True when it has just run out: then call end(). */
  advance(seconds: number) {
    this.since += seconds;
    if (this.time === null) return false;
    const length = secondsOf(this.parts);
    this.time = Math.min(length, this.time + seconds);
    return this.time >= length;
  }

  /** End the show, whether it ran out or was skipped, and give back the choice of time. */
  end() {
    const { choice } = this;
    this.choice = null;
    this.time = null;
    this.seen = true;
    this.since = 0;
    return choice;
  }

  /** Where the view is centred: on the show, on its way back, or on the visitor. */
  view(visitor: Point, calm: boolean): Point {
    if (this.time !== null) {
      return (this.looked = viewAt(this.time, visitor, calm, this.parts));
    }
    if (calm || this.since >= FESTIVAL.glide) return visitor;
    return between(this.looked, visitor, this.since / FESTIVAL.glide);
  }
}
