/* The dumpling stall: dumplings pass from the cook to the steamer to the helper, and fly into the
   Big Guest. The rules say what happens; what is drawn here shows it, so that a player can see which
   step is slow. The town stays drawn, dimmed, behind it. */
import Phaser from 'phaser';
import sheetUrl from '../../assets/game/stall.png?url';
import type { SoundName } from '../data/sound.ts';
import art from '../data/stall-art.json';
import { STALL } from '../data/stall.ts';
import {
  StallRules,
  STEPS,
  type CardKey,
  type Phase,
  type StallEvent,
  type Step,
} from '../logic/stall.ts';
import { climb } from '../logic/pitch.ts';

const PLACE = art.layout;

/** What can be picked out on the picture: the place for a card, a step, or the spare helper. */
export type StallPlace = CardKey | Step | 'spare';

export interface StallState {
  course: number;
  /** 'ending' while the last dumplings of a ring are still in the air. */
  phase: Phase | 'ending';
  /** Rings left at this course. */
  rings: number;
  placed: CardKey[];
  spare: Step | null;
  /** The most lanterns earned at each course. */
  lanterns: number[];
  eaten: number;
  trouble: Step | null;
}

export interface StallResult {
  /** 'filled' when the guest is full, 'missed' with rings to spare and 'yawn' without. */
  kind: 'filled' | 'missed' | 'yawn';
  course: number;
  lanterns: number;
}

export interface StallHooks {
  /** Whether the game must wait, as when its window is too small. */
  away(): boolean;
  /** Whether to leave out what only moves for show. */
  calm(): boolean;
  sound(name: SoundName, pitch?: number): void;
  /** The most lanterns earned at each course on earlier visits. */
  courses(): number[];
  /** How much of the foot of the screen the window there covers, in CSS pixels. */
  covered(): number;
  /** How much of the right of the screen the windows stacked there cover, in CSS pixels. */
  beside(): number;
  /** Where the picture's top left corner is, in CSS pixels, and how big one of its pixels is. */
  laid(left: number, top: number, zoom: number): void;
  changed(state: StallState): void;
  /** A ring is over, and has been shown. */
  ended(result: StallResult): void;
}

interface Point {
  x: number;
  y: number;
}

/** A thing on its way through the air. */
interface Flight {
  image: Phaser.GameObjects.Image;
  from: Point;
  to: Point;
  time: number;
  length: number;
  /** How high it arcs above a straight line. */
  height: number;
  done(): void;
}

/** A thing that rises and goes, such as a puff of steam. */
interface Wisp {
  image: Phaser.GameObjects.Image;
  time: number;
  length: number;
  rise: number;
}

/** Places for the spot of each card, as the foot of its middle, and the size of its outline. */
const SPOTS: Record<CardKey, { x: number; y: number; size: 'small' | 'wide' | 'person' }> = {
  secondSteamer: {
    x: PLACE.steamers.second[0],
    y: PLACE.steamers.second[1],
    size: 'small',
  },
  bigSteamer: { x: PLACE.steamers.big[0], y: PLACE.steamers.big[1], size: 'wide' },
  tray: { x: PLACE.workers.helper[0] + 8, y: PLACE.counter + 2, size: 'person' },
  closer: { x: PLACE.piles.helper[0] + 1, y: PLACE.counter - 22, size: 'small' },
  secondCook: { x: PLACE.workers.cook2[0] + 8, y: PLACE.counter, size: 'person' },
};
const SIZES = { small: [24, 24], wide: [46, 30], person: [20, 30] } as const;

/** The top left and size of each thing that can be picked out, in the picture's pixels. */
export function placeBox(place: StallPlace, spare: Step | null) {
  if (place === 'spare') {
    const [x, y] = PLACE.spare[spare ?? 'bench'];
    return { x: x - 3, y: y - 2, w: 22, h: 29 };
  }
  if (place === 'cook') return { x: 7, y: 66, w: 56, h: 82 };
  if (place === 'steamer') return { x: 68, y: 66, w: 56, h: 82 };
  if (place === 'helper') return { x: 126, y: 66, w: 36, h: 82 };
  const { x, y, size } = SPOTS[place];
  const [w, h] = SIZES[size];
  return { x: x - w / 2, y: y - h, w, h };
}

/** Where the balloon over a step in trouble goes, and what it shows. */
const BALLOONS: Record<Step, { x: number; kind: string }> = {
  cook: { x: PLACE.workers.cook[0] + 6, kind: 'flour' },
  steamer: { x: PLACE.steamers.first[0], kind: 'alarm' },
  helper: { x: PLACE.workers.helper[0] + 8, kind: 'yawn' },
};

/** How long each thing takes to show, in seconds. */
const HOP = 0.3;
const THROW = 0.6;
const FALL = 0.45;
const GULP = 0.2;
/** How long the guest waits before they droop again. */
const PATIENCE = 1.3;
const BETWEEN_LANTERNS = 0.3;
/** How long the guide's practice run lasts. */
const REHEARSAL = 6;
/** How many times a second the spare helper's arms change place at a step. */
const STROKES = 5;
/** How long their arm stays out after a throw. */
const FOLLOW = 0.2;

export class StallScene extends Phaser.Scene {
  private rules!: StallRules;
  private picture!: Phaser.GameObjects.Container;
  private air!: Phaser.GameObjects.Container;
  private bar!: Phaser.GameObjects.Rectangle;
  private guest!: Phaser.GameObjects.Image;
  private lanterns: Phaser.GameObjects.Image[] = [];
  private glows: Phaser.GameObjects.Image[] = [];
  private workers: Partial<Record<'cook' | 'cook2' | 'helper', Phaser.GameObjects.Image>> = {};
  private spareHand!: Phaser.GameObjects.Image;
  private bench!: Phaser.GameObjects.Image;
  private crowd: Phaser.GameObjects.Image[] = [];
  private steamers!: Record<'first' | 'second' | 'big', Phaser.GameObjects.Image>;
  private paddle!: Phaser.GameObjects.Image;
  private tray!: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Image;
  private spots: Partial<Record<CardKey, Phaser.GameObjects.Image>> = {};
  private stations: Partial<Record<Step, Phaser.GameObjects.Image>> = {};
  private balloon!: Phaser.GameObjects.Image;
  private piles!: Record<'steamer' | 'helper', Phaser.GameObjects.Image[]>;
  private heap: Phaser.GameObjects.Image[] = [];
  private floor!: Record<'steamer' | 'helper', Phaser.GameObjects.Image[]>;

  private flights: Flight[] = [];
  private wisps: Wisp[] = [];
  /** Dumplings in the air on their way to each pile, which are not yet in it. */
  private coming = { steamer: 0, helper: 0 };
  /** Dumplings that have fallen from before each step. */
  private fallen = { steamer: 0, helper: 0 };
  /** Dumplings the guest has caught, which lags the rules by the time one is in the air. */
  private caught = 0;
  private ending: { result: StallResult; wait: number } | null = null;
  private result: StallResult | null = null;
  /** Lanterns lit on the string, which follow those earned one at a time. */
  private lit = 0;
  private lighting = 0;
  private clock = 0;
  /** Each step's own rhythm while nothing runs, so that a sharp eye can spot the slow one. */
  private beat: Record<Step, number> = { cook: 0, steamer: 0, helper: 0 };
  /** When each step last moved, on the scene's clock. */
  private moved: Record<Step, number> = { cook: -9, steamer: -9, helper: -9 };
  private gulped = -9;
  /** The spare helper's share of the next dumpling from their step, up to 1. */
  private share = 0;
  private tossed = -9;
  private stroke = 0;
  private growled = false;
  private cheered = -9;
  /** The card whose spot glows. */
  private chosen: CardKey | null = null;
  /** Whether the spare helper has been picked up, so that the steps glow. */
  private held = false;

  constructor(private readonly hooks: StallHooks) {
    super({ key: 'stall' });
  }

  preload() {
    this.load.image('stall', sheetUrl);
  }

  create() {
    const sheet = this.textures.get('stall');
    for (const [name, [x, y, width, height]] of Object.entries(art.frames)) {
      if (!sheet.has(name)) sheet.add(name, 0, x, y, width, height);
    }
    this.add.rectangle(0, 0, 4000, 4000, 0x1a1040, 0.68);
    this.picture = this.add.container(0, 0);
    this.build();
    this.events.once('shutdown', () => {
      this.flights = [];
      this.wisps = [];
      this.ending = this.result = null;
    });
    this.reset();
  }

  /** Begin at the first course that still has lanterns to give. */
  reset(seed = Math.floor(Math.random() * 2 ** 32)) {
    this.rules = new StallRules(STALL, seed, this.hooks.courses());
    const open = this.rules.lanterns.findIndex((n) => n === 0);
    const less = this.rules.lanterns.findIndex((n) => n < STALL.rings);
    this.lit = this.total;
    this.begin(open >= 0 ? open : Math.max(0, less));
  }

  /** Start a course afresh. */
  begin(course: number) {
    this.rules.start(course);
    this.clearAway();
    this.changed();
  }

  place(card: CardKey) {
    if (!this.rules.place(card)) return false;
    this.chosen = null;
    this.hooks.sound('drop');
    this.changed();
    return true;
  }

  takeBack(card: CardKey) {
    if (!this.rules.takeBack(card)) return false;
    this.hooks.sound('pop');
    this.changed();
    return true;
  }

  send(step: Step) {
    if (!this.rules.send(step)) return false;
    this.held = false;
    this.share = 0;
    this.hooks.sound('drop');
    this.changed();
    return true;
  }

  /** Light the spot where a card goes, or the three steps for the spare helper. */
  point(card: CardKey | null, held = false) {
    this.chosen = card;
    this.held = held;
  }

  ring() {
    if (!this.rules.ring()) return false;
    this.clearAway();
    this.chosen = null;
    this.hooks.sound('bell');
    this.changed();
    return true;
  }

  /** A short run that costs no ring, for the guide to point at. */
  rehearse() {
    if (!this.rules.rehearse(REHEARSAL)) return;
    this.clearAway();
    this.hooks.sound('bell');
    this.changed();
  }

  update(_time: number, delta: number) {
    this.arrange();
    if (this.hooks.away()) return;
    // A long gap, such as after switching tabs, is not made up.
    this.tick(Math.min(delta, 50) / 1000);
    this.draw();
  }

  state(): StallState {
    const { course, phase, rung, placed, spare, lanterns, trouble } = this.rules;
    return {
      course,
      // Still ending until what happened has been seen.
      phase: this.ending ? 'ending' : phase,
      rings: STALL.rings - rung,
      placed: [...placed],
      spare,
      lanterns: [...lanterns],
      eaten: this.caught,
      trouble,
    };
  }

  /* For the browser tests. */

  advance(seconds: number) {
    for (let t = 0; t < seconds; t += 1 / 60) this.tick(1 / 60);
    this.draw();
  }

  /* The workings. */

  private get total() {
    return this.rules.lanterns.reduce((sum, n) => sum + n, 0);
  }

  private changed() {
    this.draw();
    this.hooks.changed(this.state());
  }

  private image(x: number, y: number, frame: string, to = this.picture) {
    const image = this.add.image(x, y, 'stall', frame).setOrigin(0);
    to.add(image);
    return image;
  }

  /** An image that stands on the middle of its foot. */
  private standing(x: number, y: number, frame: string, to = this.picture) {
    return this.image(x, y, frame, to).setOrigin(0.5, 1);
  }

  private build() {
    this.lanterns = [];
    this.glows = [];
    this.crowd = [];
    this.spots = {};
    this.stations = {};
    this.image(0, 0, 'bg');
    for (const [x, y] of PLACE.lanterns) {
      this.glows.push(this.image(x + 5, y + 7, 'glow').setOrigin(0.5));
      this.lanterns.push(this.image(x, y, 'lantern-off'));
    }
    for (const role of ['cook2', 'cook', 'helper'] as const) {
      const [x, y] = PLACE.workers[role];
      this.workers[role] = this.image(x, y, `${role}0`);
    }
    this.image(PLACE.frame, PLACE.frame, 'counter');
    const [first, second, big] = [PLACE.steamers.first, PLACE.steamers.second, PLACE.steamers.big];
    this.steamers = {
      first: this.standing(first[0], first[1], 'steamer'),
      second: this.standing(second[0], second[1], 'steamer'),
      big: this.standing(big[0], big[1], 'steamer-big'),
    };
    this.arrow = this.image(PLACE.piles.helper[0] - 9, PLACE.counter - 40, 'arrow');
    const hand = PLACE.workers.helper;
    this.paddle = this.standing(hand[0] + 17, PLACE.counter + 1, 'paddle0');
    this.tray = this.standing(hand[0] + 4, PLACE.counter - 2, 'tray');
    this.piles = { steamer: this.stack('steamer', 'raw'), helper: this.stack('helper', 'done') };
    this.heap = Array.from({ length: 6 }, (_, i) => {
      // In front of the cook, who peeks out from behind them.
      const row = i < 3 ? 0 : i < 5 ? 1 : 2;
      const along = i < 3 ? i * 9 : i < 5 ? 4 + (i - 3) * 9 : 9;
      return this.standing(12 + along, PLACE.counter + 2 - row * 6, 'raw');
    });
    this.floor = {
      steamer: this.scatter('steamer', 'raw'),
      helper: this.scatter('helper', 'done'),
    };
    this.guest = this.image(PLACE.guest[0], PLACE.guest[1], 'guest-droopy');
    const { x, y } = PLACE.tummy;
    this.image(x - 11, y - 3, 'tummy');
    this.bar = this.add.rectangle(x, y + 1, 1, PLACE.tummy.h - 2, 0xffd064).setOrigin(0);
    this.picture.add(this.bar);
    this.bench = this.image(PLACE.bench[0], PLACE.bench[1], 'bench');
    this.crowd = PLACE.crowd.map(([name, cx, cy]) =>
      this.image(cx as number, cy as number, `back-${name}0`),
    );
    this.spareHand = this.image(0, 0, 'spare0');
    for (const card of Object.keys(SPOTS) as CardKey[]) {
      const { x: sx, y: sy, size } = SPOTS[card];
      this.spots[card] = this.standing(sx, sy, `spot-${size}0`);
    }
    for (const step of STEPS) {
      const box = placeBox(step, null);
      this.stations[step] = this.standing(box.x + box.w / 2, PLACE.counter + 1, 'spot-person0');
    }
    this.balloon = this.standing(0, 0, 'balloon-alarm');
    this.air = this.add.container(0, 0);
    this.picture.add(this.air);
  }

  /** The dumplings that wait before a step, two to a row. */
  private stack(step: 'steamer' | 'helper', frame: string) {
    const [x] = PLACE.piles[step];
    return Array.from({ length: 8 }, (_, i) => {
      const spot = this.slot(step, i);
      return this.standing(spot.x || x, spot.y, frame);
    });
  }

  private slot(step: 'steamer' | 'helper', i: number): Point {
    const [x, y] = PLACE.piles[step];
    const row = Math.floor(i / 2);
    return { x: x - 6 + (i % 2) * 12 + (row % 2), y: y - row * 7 };
  }

  /** Where fallen dumplings lie, below the pile they fell from. */
  private scatter(step: 'steamer' | 'helper', frame: string) {
    return Array.from({ length: 12 }, (_, i) => {
      const { x, y } = this.ground(step, i);
      return this.standing(x, y, frame);
    });
  }

  private ground(step: 'steamer' | 'helper', i: number): Point {
    const [x, y] = PLACE.fallen[step];
    const across = [0, -12, 12, -6, 6, -18, 18, -9, 9, -15, 15, 2][i % 12];
    return { x: x + across, y: y + [8, 6, 9, 3, 4, 10, 7, 11, 1, 3, 2, 12][i % 12] };
  }

  private clearAway() {
    for (const { image } of [...this.flights, ...this.wisps]) image.destroy();
    this.flights = [];
    this.wisps = [];
    this.coming = { steamer: 0, helper: 0 };
    this.fallen = { steamer: 0, helper: 0 };
    this.caught = 0;
    this.ending = this.result = null;
    this.share = 0;
    this.tossed = -9;
    this.gulped = this.clock;
    this.growled = false;
  }

  /** Put the picture where it clears the windows at the foot and the right of the screen. */
  private arrange() {
    const { width, height, zoom } = this.scale;
    const [scrollX, scrollY] = [Math.floor(-width / 2), Math.floor(-height / 2)];
    this.cameras.main.setScroll(scrollX, scrollY);
    const [w, h] = PLACE.size;
    const free = height - Math.ceil(this.hooks.covered() / zoom);
    const x = Math.floor(-w / 2) - Math.floor(Math.ceil(this.hooks.beside() / zoom) / 2);
    const y = Math.max(2, Math.round((free - h) / 2)) + scrollY;
    this.picture.setPosition(x, y);
    this.hooks.laid((x - scrollX) * zoom, (y - scrollY) * zoom, zoom);
  }

  private tick(seconds: number) {
    this.clock += seconds;
    if (this.rules.phase === 'running') {
      const trouble = this.rules.trouble;
      for (const event of this.rules.step(seconds)) this.hear(event);
      if (this.rules.trouble !== trouble) this.hooks.changed(this.state());
      if (!this.growled && this.clock - this.gulped > PATIENCE) {
        this.growled = true;
        this.hooks.sound('growl');
      }
    } else if (!this.ending) {
      this.hum(seconds);
    }
    this.toil();
    this.fly(seconds);
    this.drift(seconds);
    this.light(seconds);
    if (this.ending) {
      this.ending.wait -= seconds;
      if (this.ending.wait <= 0 && !this.flights.length) this.finish();
    }
  }

  /** Before the bell, each step keeps its own time. */
  private hum(seconds: number) {
    for (const step of STEPS) {
      this.beat[step] += seconds * this.rules.speed(step) * 0.6;
      if (this.beat[step] < 1) continue;
      this.beat[step] -= 1;
      this.move(step);
    }
  }

  /** The spare helper's arms, and the flour or sparks that each stroke throws up. */
  private toil() {
    const stroke = Math.floor(this.clock * STROKES) % 2;
    if (stroke === this.stroke) return;
    this.stroke = stroke;
    const at = this.rules.spare;
    if (!stroke || !at || this.hooks.calm()) return;
    if (at === 'cook') {
      const { x, y } = this.atWork('dough');
      this.puff(x - 11, y + 5, 'puff0', 6);
    } else if (at === 'steamer') {
      const { x, y } = this.atWork('stove');
      this.puff(x, y - 4, 'spark', 16);
    }
  }

  /** A place in the spare helper's working pictures, where they are now. */
  private atWork(spot: keyof typeof PLACE.work): Point {
    const [x, y] = PLACE.spare[this.rules.spare ?? 'bench'];
    const [cx, cy] = PLACE.work.child;
    const [wx, wy] = PLACE.work[spot];
    return { x: x - cx + wx, y: y - cy + wy };
  }

  /** Whether this dumpling is the spare helper's work: they get as large a share of them as they
      add to the step's speed. */
  private bySpare(step: Step) {
    const { trouble } = this.rules.now;
    if (!trouble || this.rules.spare !== step) return false;
    this.share += trouble.help / this.rules.speed(step);
    if (this.share < 1) return false;
    this.share -= 1;
    return true;
  }

  /** A step does its bit: the cook kneads, the steamer puffs or the paddle flicks. */
  private move(step: Step) {
    this.moved[step] = this.clock;
    if (step !== 'steamer' || this.hooks.calm()) return;
    const big = this.rules.placed.includes('bigSteamer');
    const [x, y] = big ? PLACE.steamers.big : PLACE.steamers.first;
    this.puff(x, y - (big ? 32 : 28), 'puff0');
    if (this.rules.placed.includes('secondSteamer')) {
      this.puff(PLACE.steamers.second[0], y - 28, 'puff0');
    }
  }

  private puff(x: number, y: number, frame: string, rise = 14) {
    const image = this.standing(x, y, frame, this.air);
    this.wisps.push({ image, time: 0, length: 0.9, rise });
  }

  private hear(event: StallEvent) {
    if (event.kind === 'passed') {
      const { from } = event;
      // At the steamer the spare helper fans the fire, so every dumpling still leaves from the pot.
      const theirs = from !== 'steamer' && this.bySpare(from);
      if (!theirs) this.move(from);
      if (from === 'cook') {
        this.hop('steamer', 'raw', theirs ? this.atWork('dough') : this.hands('cook'));
      } else if (from === 'steamer') {
        this.hop('helper', 'done', this.pot());
      } else {
        if (theirs) this.tossed = this.clock;
        this.throwOne(theirs ? this.atWork('throw') : this.paddleEnd());
      }
    } else if (event.kind === 'tumbled') {
      this.tumble(event.before as 'steamer' | 'helper');
    } else if (event.kind === 'trouble') {
      this.hooks.sound('tip');
    } else if (event.kind === 'shown') {
      this.hooks.changed(this.state());
    } else {
      const filled = event.kind === 'filled';
      this.ending = {
        wait: 0.5,
        result: {
          kind: filled ? 'filled' : this.rules.phase === 'yawn' ? 'yawn' : 'missed',
          course: this.rules.course,
          lanterns: filled ? event.lanterns : 0,
        },
      };
      this.hooks.changed(this.state());
    }
  }

  private hands(role: 'cook'): Point {
    const [x, y] = PLACE.workers[role];
    return { x: x + 12, y: y + 20 };
  }

  private pot(): Point {
    const big = this.rules.placed.includes('bigSteamer');
    const [x, y] = big ? PLACE.steamers.big : PLACE.steamers.first;
    return { x, y: y - 20 };
  }

  private paddleEnd(): Point {
    const [x, y] = PLACE.workers.helper;
    return { x: x + 18, y: y + 8 };
  }

  /** A dumpling hops along the counter to the pile before the next step. */
  private hop(pile: 'steamer' | 'helper', frame: string, from: Point) {
    if (this.hooks.calm()) return;
    const at = Math.min(7, Math.max(0, this.rules.waiting[pile] - 1));
    this.coming[pile] += 1;
    this.launch(frame, from, this.slot(pile, at), HOP, 14, () => (this.coming[pile] -= 1));
  }

  /** The counter is full: the dumpling that was on its way falls off it. */
  private tumble(pile: 'steamer' | 'helper') {
    const landed = () => {
      this.fallen[pile] += 1;
      this.hooks.sound('plop');
    };
    if (this.hooks.calm()) return landed();
    const flight = this.flights.at(-1);
    if (flight) {
      // It was counted as on its way to the pile, and now it is not.
      flight.done();
      flight.image.destroy();
      this.flights.pop();
    }
    const n = this.fallen[pile];
    const to =
      pile === 'steamer' && n < 6 ? this.heap[n] : this.ground(pile, this.landing(pile, n));
    const top = this.slot(pile, this.rules.now.counter - 1);
    this.launch(
      pile === 'steamer' ? 'raw' : 'done',
      { x: top.x, y: top.y - 6 },
      to,
      FALL,
      12,
      landed,
    );
  }

  /** Which place on the ground the n-th dumpling from a pile takes. */
  private landing(pile: 'steamer' | 'helper', n: number) {
    return pile === 'steamer' ? n - 6 : n;
  }

  /** A dumpling flies to the guest, flicked by the helper or thrown by the spare. */
  private throwOne(from: Point) {
    const caught = () => {
      this.caught += 1;
      this.gulped = this.clock;
      this.growled = false;
      // A step higher for every few, as the tummy fills.
      this.hooks.sound('pop', climb('A4', Math.floor(this.caught / 5)));
      if (!this.hooks.calm()) this.puff(PLACE.mouth[0] + 24, PLACE.mouth[1] - 24, 'plus', 16);
    };
    if (this.hooks.calm()) return caught();
    const [mx, my] = PLACE.mouth;
    this.launch('done', from, { x: mx, y: my + 6 }, THROW, 42, caught);
  }

  private launch(
    frame: string,
    from: Point,
    to: Point,
    length: number,
    height: number,
    done: () => void,
  ) {
    const image = this.standing(from.x, from.y, frame, this.air);
    this.flights.push({ image, from, to: { x: to.x, y: to.y }, time: 0, length, height, done });
  }

  private fly(seconds: number) {
    this.flights = this.flights.filter((flight) => {
      flight.time += seconds;
      const t = Math.min(1, flight.time / flight.length);
      const { from, to, image, height } = flight;
      image.setPosition(
        Math.round(from.x + (to.x - from.x) * t),
        Math.round(from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * height),
      );
      if (t < 1) return true;
      image.destroy();
      flight.done();
      return false;
    });
  }

  private drift(seconds: number) {
    this.wisps = this.wisps.filter((wisp) => {
      const step = (seconds / wisp.length) * wisp.rise;
      wisp.time += seconds;
      wisp.image.y -= step;
      wisp.image.setAlpha(Math.min(1, 2 * (1 - wisp.time / wisp.length)));
      if (wisp.time < wisp.length) return true;
      wisp.image.destroy();
      return false;
    });
  }

  /** Lanterns earned light one at a time. */
  private light(seconds: number) {
    if (this.lit >= this.total) return;
    this.lighting += seconds;
    if (this.lighting < BETWEEN_LANTERNS) return;
    this.lighting = 0;
    this.lit += 1;
    this.hooks.sound('twinkle');
  }

  private finish() {
    const { result } = this.ending!;
    this.ending = null;
    this.result = result;
    if (result.kind === 'filled') {
      this.cheered = this.clock;
      this.hooks.sound('stamp');
      this.hooks.sound('grand');
    } else {
      this.hooks.sound(result.kind === 'yawn' ? 'yawn' : 'done');
    }
    this.changed();
    this.hooks.ended(result);
  }

  /** Bring the picture up to date with where things stand. */
  private draw() {
    const rules = this.rules;
    const calm = this.hooks.calm();
    const has = (card: CardKey) => rules.placed.includes(card);
    const third = !!rules.now.trouble;
    const trouble = rules.trouble;

    this.lanterns.forEach((lantern, i) => {
      const on = i < this.lit;
      lantern.setFrame(on ? `lantern${i % 2}` : 'lantern-off');
      const flicker = calm ? 0 : Math.sin(this.clock * 3 + i * 1.7) * 0.12;
      this.glows[i].setVisible(on).setAlpha(0.85 + flicker);
    });

    // The people bob as they work.
    const pose = (step: Step) => (!calm && this.clock - this.moved[step] < 0.14 ? 1 : 0);
    this.workers.cook!.setFrame(`cook${pose('cook')}`);
    this.workers.cook2!.setVisible(has('secondCook')).setFrame(`cook2${1 - pose('cook')}`);
    this.workers.helper!.setFrame(`helper${pose('helper')}`);
    this.paddle.setFrame(`paddle${pose('helper')}`);
    this.tray.setVisible(has('tray'));
    this.arrow.setVisible(has('closer'));

    const nudge = has('closer') ? 6 : 0;
    const big = has('bigSteamer');
    const lid = trouble === 'steamer' ? '-stuck' : '';
    const { first, second, big: wide } = this.steamers;
    first
      .setVisible(!big)
      .setFrame(`steamer${lid}`)
      .setX(PLACE.steamers.first[0] + nudge);
    second.setVisible(has('secondSteamer'));
    wide
      .setVisible(big)
      .setFrame(`steamer-big${lid}`)
      .setX(PLACE.steamers.big[0] + nudge);

    for (const pile of ['steamer', 'helper'] as const) {
      const shown = rules.waiting[pile] - this.coming[pile];
      this.piles[pile].forEach((image, i) => image.setVisible(i < shown));
      const fallen = this.fallen[pile] - (pile === 'steamer' ? 6 : 0);
      this.floor[pile].forEach((image, i) => image.setVisible(i < fallen));
    }
    this.heap.forEach((image, i) => image.setVisible(i < this.fallen.steamer));

    this.bar.width = Math.max(
      0.01,
      Math.round(PLACE.tummy.w * Math.min(1, this.caught / rules.now.target)),
    );
    this.bar.setVisible(this.caught > 0);
    this.guest.setFrame(`guest-${this.face()}`);
    // Breathing, and a little squash at each gulp.
    const breath = !calm && Math.floor(this.clock * 1.4) % 2 ? 1 : 0;
    const gulp = !calm && this.clock - this.gulped < GULP && this.caught > 0 ? 2 : 0;
    this.guest.setY(PLACE.guest[1] + Math.max(breath, gulp));

    const cheering = !calm && this.clock - this.cheered < 4;
    this.crowd.forEach((person, i) => {
      const [name, , y] = PLACE.crowd[i] as [string, number, number];
      const up = cheering && Math.floor(this.clock * 6 + i) % 2 === 0;
      person.setY(y - (up ? 3 : 0)).setFrame(`back-${name}${up ? 1 : 0}`);
    });

    this.bench.setVisible(third);
    this.drawSpare(third);

    const bright = !calm && Math.floor(this.clock * 3) % 2 ? 1 : 0;
    for (const [card, image] of Object.entries(this.spots)) {
      image
        .setVisible(card === this.chosen)
        .setFrame(`spot-${SPOTS[card as CardKey].size}${bright}`);
    }
    for (const [step, image] of Object.entries(this.stations)) {
      image.setVisible(this.held && step !== rules.spare).setFrame(`spot-person${bright}`);
    }

    this.balloon.setVisible(!!trouble);
    if (trouble) {
      const { x, kind } = BALLOONS[trouble];
      const bob = !calm && Math.floor(this.clock * 4) % 2 ? 1 : 0;
      this.balloon.setFrame(`balloon-${kind}`).setPosition(x, PLACE.counter - 27 - bob);
    }
  }

  /** The spare helper waits on the bench, or does their step's job for as long as they are at it. */
  private drawSpare(third: boolean) {
    const { spare, phase } = this.rules;
    this.spareHand.setVisible(third);
    if (!spare) {
      const [x, y] = PLACE.spare.bench;
      this.spareHand.setPosition(x, y).setFrame('spare0');
      return;
    }
    // While the stall runs, they throw only when there is a dumpling to throw.
    let pose = this.stroke;
    if (spare === 'helper' && phase === 'running') {
      pose = this.clock - this.tossed < FOLLOW ? 1 : 0;
    }
    const [x, y] = PLACE.spare[spare];
    const [cx, cy] = PLACE.work.child;
    this.spareHand
      .setPosition(x - cx, y - cy)
      .setFrame(`spare-${spare}${this.hooks.calm() ? 0 : pose}`);
  }

  private face() {
    const { phase } = this.rules;
    if (phase === 'yawn' && !this.ending) return 'sigh';
    if (this.result?.kind === 'filled') return 'full';
    if (this.caught > 0 && this.clock - this.gulped < GULP) return 'gape';
    if (phase === 'running' || this.ending) {
      // A dumpling on its way opens their mouth.
      if (this.flights.some((flight) => flight.height > 30 && flight.time > flight.length / 2)) {
        return 'gape';
      }
      return this.clock - this.gulped > PATIENCE ? 'droopy' : 'bright';
    }
    if (this.result?.kind === 'missed') return 'sigh';
    // Brighter with each course done.
    return (['droopy', 'brighter', 'bright'] as const)[this.rules.course];
  }
}
