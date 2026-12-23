/* The rules of the dumpling stall: dumplings pass from the cook to the steamer to the helper, who
   throws them to the guest. A line is only as fast as its slowest step, and the player has to find
   that step and help it. */
import { random } from './random.ts';

export const STEPS = ['cook', 'steamer', 'helper'] as const;
export type Step = (typeof STEPS)[number];

export type CardKey = 'secondSteamer' | 'bigSteamer' | 'tray' | 'closer' | 'secondCook';

export interface Course {
  /** How fast each step works, in dumplings a second. */
  speeds: Record<Step, number>;
  /** The cards on offer, and how many of them may be used at once. */
  cards: readonly CardKey[];
  picks: number;
  /** Dumplings that fill the guest's tummy. */
  target: number;
  /** How many dumplings can wait before a step. Any more tumble off. */
  counter: number;
  /**
   * Trouble strikes one step at a time, each for `lasts` seconds, and slows it to `speed`. A spare
   * helper can be sent to a step, which adds `help` to it.
   */
  trouble?: { lasts: number; speed: number; help: number };
}

export interface StallSettings {
  run: number;
  rings: number;
  cards: Record<CardKey, { step: Step; adds: number }>;
  courses: readonly Course[];
}

export type StallEvent =
  /** A step finished a dumpling and sent it on. The helper's goes to the guest. */
  | { kind: 'passed'; from: Step }
  /** The counter before a step was full, so a dumpling fell off it. */
  | { kind: 'tumbled'; before: Step }
  | { kind: 'trouble'; at: Step }
  /** The ring ended, with the guest full or still hungry. */
  | { kind: 'filled'; lanterns: number }
  | { kind: 'missed' }
  /** A practice run ended. */
  | { kind: 'shown' };

export type Phase = 'choosing' | 'running' | 'filled' | 'yawn';

/** The stall moves in whole ticks, so that a ring plays the same on every screen. */
export const TICKS = 60;

/** A tummy that is filled is a course done, however many lanterns it earned. */
export const coursesFilled = (lanterns: readonly number[]) => lanterns.filter((n) => n > 0).length;

export class StallRules {
  course = 0;
  phase: Phase = 'choosing';
  /** Cards in use. */
  placed: CardKey[] = [];
  /** Rings used at this course. */
  rung = 0;
  /** Dumplings the guest has had this ring. */
  eaten = 0;
  /** Dumplings waiting before each step. The cook never waits for one. */
  waiting: Record<Step, number> = { cook: 0, steamer: 0, helper: 0 };
  /** Where the spare helper stands. */
  spare: Step | null = null;
  /** The order trouble comes in this ring. */
  order: Step[] = [];
  /** The most lanterns earned at each course, with 0 for one not yet filled. */
  readonly lanterns: number[];
  readonly settings: StallSettings;
  /** How much of its dumpling each step has done, out of TICKS. */
  private done: Record<Step, number> = { cook: 0, steamer: 0, helper: 0 };
  private tick = 0;
  private owed = 0;
  /** How many ticks a practice run lasts, or 0 for a ring that counts. */
  private practice = 0;
  private readonly draw: () => number;

  constructor(settings: StallSettings, seed: number, lanterns: readonly number[] = []) {
    this.settings = settings;
    this.draw = random(seed);
    this.lanterns = settings.courses.map((_, i) => lanterns[i] ?? 0);
    this.start(0);
  }

  get now(): Course {
    return this.settings.courses[this.course];
  }

  /** Seconds since the bell. */
  get time() {
    return this.tick / TICKS;
  }

  /** The step in trouble, if one is. */
  get trouble(): Step | null {
    const { trouble } = this.now;
    if (!trouble || this.phase !== 'running') return null;
    return this.order[Math.floor(this.tick / (trouble.lasts * TICKS))] ?? null;
  }

  /** Whether every course has been filled, which starts the festival. */
  get fed() {
    return coursesFilled(this.lanterns) === this.settings.courses.length;
  }

  /** How fast a step works at this moment, in dumplings a second. */
  speed(step: Step) {
    const { speeds, trouble } = this.now;
    let speed = speeds[step];
    for (const card of this.placed) {
      const { step: helped, adds } = this.settings.cards[card];
      if (helped === step) speed += adds;
    }
    if (trouble) {
      if (this.trouble === step) speed = trouble.speed;
      if (this.spare === step) speed += trouble.help;
    }
    return speed;
  }

  /** How far a step is through its dumpling, from 0 up to 1. */
  progress(step: Step) {
    return this.done[step] / TICKS;
  }

  /** Begin a course with everything put away. */
  start(course: number) {
    this.course = course;
    this.phase = 'choosing';
    this.placed = [];
    this.rung = 0;
    this.spare = null;
    this.clear();
  }

  place(card: CardKey) {
    const { cards, picks } = this.now;
    if (this.phase !== 'choosing' || !cards.includes(card)) return false;
    if (this.placed.includes(card) || this.placed.length >= picks) return false;
    this.placed.push(card);
    return true;
  }

  takeBack(card: CardKey) {
    if (this.phase !== 'choosing' || !this.placed.includes(card)) return false;
    this.placed = this.placed.filter((other) => other !== card);
    return true;
  }

  /** Send the spare helper to a step, before the bell or while the stall runs. */
  send(step: Step) {
    if (!this.now.trouble || (this.phase !== 'choosing' && this.phase !== 'running')) return false;
    this.spare = step;
    return true;
  }

  /** Run the stall for a while without using a ring, to show where dumplings pile up. */
  rehearse(seconds: number) {
    if (this.phase !== 'choosing' || this.now.trouble) return false;
    this.clear();
    this.practice = seconds * TICKS;
    this.phase = 'running';
    return true;
  }

  ring() {
    if (this.phase !== 'choosing') return false;
    this.clear();
    this.rung += 1;
    this.phase = 'running';
    if (this.now.trouble) this.order = this.shuffled();
    return true;
  }

  /** Move the stall on, and give back what happened. */
  step(seconds: number): StallEvent[] {
    const events: StallEvent[] = [];
    this.owed += seconds * TICKS;
    // A whisker, so that ticks that add up to one are not lost to rounding.
    while (this.owed >= 1 - 1e-6 && this.phase === 'running') {
      this.owed -= 1;
      this.advance(events);
    }
    if (this.phase !== 'running') this.owed = 0;
    return events;
  }

  private clear() {
    this.eaten = 0;
    this.tick = 0;
    this.owed = 0;
    this.practice = 0;
    this.order = [];
    this.done = { cook: 0, steamer: 0, helper: 0 };
    // One already waits at each step, so that the guest is not kept waiting for the first.
    this.waiting = { cook: 0, steamer: 1, helper: 1 };
  }

  /** The steps in a random order, never the same twice running. */
  private shuffled() {
    const last = this.lastOrder.join();
    let order: Step[];
    do {
      order = [...STEPS];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(this.draw() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    } while (order.join() === last);
    this.lastOrder = order;
    return order;
  }

  private lastOrder: Step[] = [];

  private advance(events: StallEvent[]) {
    const struck = this.trouble;
    const lasts = (this.now.trouble?.lasts ?? 0) * TICKS;
    if (struck && this.tick % lasts === 0) events.push({ kind: 'trouble', at: struck });
    // From the guest's end, so that a dumpling takes at least a tick to pass each step.
    for (let i = STEPS.length - 1; i >= 0; i--) {
      const step = STEPS[i];
      const next = STEPS[i + 1];
      if (step !== 'cook' && !this.waiting[step]) {
        this.done[step] = 0;
        continue;
      }
      this.done[step] += this.speed(step);
      if (this.done[step] < TICKS) continue;
      this.done[step] -= TICKS;
      if (step !== 'cook') this.waiting[step] -= 1;
      events.push({ kind: 'passed', from: step });
      if (!next) this.eaten += 1;
      else if (this.waiting[next] < this.now.counter) this.waiting[next] += 1;
      else events.push({ kind: 'tumbled', before: next });
    }
    this.tick += 1;
    this.end(events);
  }

  private end(events: StallEvent[]) {
    if (this.practice) {
      if (this.tick < this.practice) return;
      this.practice = 0;
      this.phase = 'choosing';
      events.push({ kind: 'shown' });
    } else if (this.eaten >= this.now.target) {
      const lanterns = this.settings.rings - this.rung + 1;
      this.phase = 'filled';
      this.lanterns[this.course] = Math.max(this.lanterns[this.course], lanterns);
      events.push({ kind: 'filled', lanterns });
    } else if (this.tick >= this.settings.run * TICKS) {
      this.phase = this.rung < this.settings.rings ? 'choosing' : 'yawn';
      events.push({ kind: 'missed' });
    }
  }
}
