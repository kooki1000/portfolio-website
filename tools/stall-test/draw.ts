/* The stall in plain shapes, for trying the rules before any art is drawn. */
import { STEPS, type CardKey, type Step } from '../../src/game/logic/stall.ts';

export const WIDTH = 960;
export const HEIGHT = 430;

export type Point = { x: number; y: number };

/** Where each step stands. */
export const PLACES: Record<Step, number> = { cook: 110, steamer: 345, helper: 585 };
/** The counter the piles stand on, before each step that waits for dumplings. */
export const PILES: Record<Step, number> = { cook: 0, steamer: 225, helper: 478 };
export const COUNTER = 300;
export const GROUND = 408;
export const HAND: Point = { x: 652, y: 214 };
export const MOUTH: Point = { x: 800, y: 232 };
/** Where the spare helper waits, under the counter. */
export const BENCH: Point = { x: 450, y: 384 };

/** Where each card goes. */
export const SPOTS: Record<CardKey, Point> = {
  secondSteamer: { x: 345, y: 150 },
  bigSteamer: { x: 345, y: 262 },
  tray: { x: 618, y: 262 },
  closer: { x: 420, y: 328 },
  secondCook: { x: 48, y: 248 },
};

export interface Flight {
  from: Point;
  to: Point;
  /** How far along, from 0 to 1, and how long it takes. */
  along: number;
  takes: number;
  /** Which pile it is bound for, or the guest. */
  bound: Step | 'guest';
  raw: boolean;
}

export interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  raw: boolean;
}

export interface Scene {
  /** How far each step is through its dumpling, from 0 to 1. */
  beat: Record<Step, number>;
  waiting: Record<Step, number>;
  cards: readonly CardKey[];
  trouble: Step | null;
  /** Where the spare helper is drawn, on a night that has one. */
  spare: Point | null;
  flights: Flight[];
  crumbs: Crumb[];
  /** Words that float up by the guest and fade, with their age in seconds. */
  pops: { x: number; y: number; age: number }[];
  face: 'droopy' | 'waiting' | 'eating' | 'full';
  /** Courses filled so far, which brightens the guest and lights the lanterns. */
  filled: number;
  /** How full the tummy is, from 0 to 1. */
  tummy: number;
  /** How much of the ring is left, from 0 to 1, while the stall runs. */
  left: number | null;
  clock: number;
  cheering: boolean;
}

/** Up, then down again, over one dumpling. */
const lift = (beat: number) => Math.sin(beat * Math.PI);

export function draw(c: CanvasRenderingContext2D, s: Scene) {
  c.clearRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = '#2e2352';
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = '#42305f';
  c.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
  lanternString(c, s);
  if (s.left !== null) {
    c.fillStyle = '#ffe39a';
    c.fillRect(0, 0, WIDTH * s.left, 5);
  }
  guest(c, s);

  const shake = (step: Step) => (s.trouble === step ? Math.sin(s.clock * 45) * 3 : 0);
  cook(c, s, PLACES.cook + shake('cook'));
  steamer(c, s, PLACES.steamer + (s.cards.includes('closer') ? 30 : 0) + shake('steamer'));
  helper(c, s, PLACES.helper + shake('helper'));
  counter(c);

  for (const step of ['steamer', 'helper'] as const) pile(c, s, step);
  cookTool(c, s, PLACES.cook + shake('cook'));
  for (const crumb of s.crumbs) {
    c.globalAlpha = Math.max(0, Math.min(1, 4 - crumb.age));
    dumpling(c, crumb.x, crumb.y, crumb.raw);
  }
  c.globalAlpha = 1;
  for (const f of s.flights) {
    const x = f.from.x + (f.to.x - f.from.x) * f.along;
    const arc = f.bound === 'guest' ? 80 : 28;
    const y = f.from.y + (f.to.y - f.from.y) * f.along - Math.sin(f.along * Math.PI) * arc;
    dumpling(c, x, y, f.raw);
  }

  c.textAlign = 'center';
  c.font = '18px system-ui, sans-serif';
  c.fillStyle = '#d5dbff';
  const names = { cook: 'Cook', steamer: 'Steamer', helper: 'Helper' };
  for (const step of STEPS) c.fillText(names[step], PLACES[step], 352);

  if (s.trouble) troubleSign(c, s.trouble);
  if (s.spare) spare(c, s.spare);
  for (const pop of s.pops) {
    c.globalAlpha = 1 - pop.age / 0.7;
    c.font = 'bold 20px system-ui, sans-serif';
    c.fillStyle = '#ffe39a';
    c.fillText('+1', pop.x, pop.y - pop.age * 45);
  }
  c.globalAlpha = 1;
  if (s.cheering) townsfolk(c, s.clock);
}

function box(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  radius = 8,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fillStyle = fill;
  c.fill();
}

function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function line(c: CanvasRenderingContext2D, from: Point, to: Point, width: number, colour: string) {
  c.beginPath();
  c.moveTo(from.x, from.y);
  c.lineTo(to.x, to.y);
  c.lineWidth = width;
  c.lineCap = 'round';
  c.strokeStyle = colour;
  c.stroke();
}

function dumpling(c: CanvasRenderingContext2D, x: number, y: number, raw: boolean) {
  disc(c, x, y, 13, raw ? '#d8c08d' : '#fdf8ee');
  c.lineWidth = 2;
  c.strokeStyle = raw ? '#8d7346' : '#b9a98e';
  c.stroke();
  line(c, { x: x - 5, y: y - 8 }, { x, y: y - 3 }, 2, c.strokeStyle);
  line(c, { x: x + 5, y: y - 8 }, { x, y: y - 3 }, 2, c.strokeStyle);
}

function counter(c: CanvasRenderingContext2D) {
  box(c, 36, COUNTER, 640, 20, '#8a5636', 4);
  for (const x of [52, 340, 646]) box(c, x, COUNTER + 20, 14, GROUND - COUNTER - 20, '#6b4029', 2);
}

function person(c: CanvasRenderingContext2D, x: number, y: number, colour: string, beat: number) {
  const bob = lift(beat) * 6;
  box(c, x - 28, y - 62 + bob, 56, 80 - bob, colour, 20);
  disc(c, x, y - 80 + bob, 20, '#f0c49b');
  disc(c, x - 7, y - 83 + bob, 2.5, '#3b2b2b');
  disc(c, x + 7, y - 83 + bob, 2.5, '#3b2b2b');
}

function cook(c: CanvasRenderingContext2D, s: Scene, x: number) {
  const hat = (at: number, beat: number) => {
    const bob = lift(beat) * 6;
    box(c, at - 17, 186 + bob, 34, 22, '#fff', 8);
  };
  if (s.cards.includes('secondCook')) {
    person(c, x - 62, 284, '#c9783a', (s.beat.cook + 0.5) % 1);
    hat(x - 62, (s.beat.cook + 0.5) % 1);
  }
  person(c, x, 284, '#e8964b', s.beat.cook);
  hat(x, s.beat.cook);
}

/** The rolling pin, lifted high and brought down once for each dumpling. */
function cookTool(c: CanvasRenderingContext2D, s: Scene, x: number) {
  const y = COUNTER - 8 - lift(s.beat.cook) * 40;
  box(c, x - 34, y - 7, 68, 14, '#d9a066', 7);
  disc(c, x - 36, y, 6, '#f0c49b');
  disc(c, x + 36, y, 6, '#f0c49b');
}

function steamer(c: CanvasRenderingContext2D, s: Scene, x: number) {
  const big = s.cards.includes('bigSteamer');
  const w = big ? 128 : 92;
  const h = big ? 72 : 48;
  const basket = (top: number, width: number, height: number) => {
    box(c, x - width / 2, top, width, height, '#c08a52', 6);
    for (let y = top + 12; y < top + height; y += 16) {
      line(c, { x: x - width / 2 + 3, y }, { x: x + width / 2 - 3, y }, 3, '#8d5f33');
    }
  };
  const lid = (top: number, width: number) => {
    const y = top - lift(s.beat.steamer) * 26;
    box(c, x - width / 2 - 4, y - 16, width + 8, 18, '#e0b074', 9);
    disc(c, x, y - 19, 6, '#8d5f33');
    // A puff of steam as each dumpling comes out.
    if (s.beat.steamer > 0.6) {
      c.globalAlpha = 1 - s.beat.steamer;
      for (const [dx, dy, r] of [
        [-30, -34, 9],
        [0, -46, 12],
        [28, -36, 8],
      ]) {
        disc(c, x + dx, y + dy - (s.beat.steamer - 0.6) * 40, r, '#fff');
      }
      c.globalAlpha = 1;
    }
  };
  const top = COUNTER - h;
  basket(top, w, h);
  if (s.cards.includes('secondSteamer')) {
    basket(top - h - 26, w, h);
    lid(top - h - 26, w);
    for (const dx of [-w / 2 + 8, w / 2 - 14]) box(c, x + dx, top - 26, 6, 26, '#8d5f33', 2);
  } else lid(top, w);
}

function helper(c: CanvasRenderingContext2D, s: Scene, x: number) {
  person(c, x, 284, '#5f9bd6', s.beat.helper);
  // The arm winds up, then swings down to throw.
  const beat = s.beat.helper;
  const angle = beat < 0.75 ? 0.6 - (beat / 0.75) * 1.9 : -1.3 + ((beat - 0.75) / 0.25) * 1.1;
  const shoulder = { x: x + 22, y: 232 };
  const hand = {
    x: shoulder.x + Math.cos(angle) * 46,
    y: shoulder.y + Math.sin(angle) * 46,
  };
  line(c, shoulder, hand, 10, '#f0c49b');
  if (s.cards.includes('tray')) box(c, hand.x - 24, hand.y - 2, 48, 8, '#cfd4e8', 3);
  if (s.waiting.helper > 0 && beat > 0) dumpling(c, hand.x, hand.y - 12, false);
}

/** The dumplings waiting before a step, stacked from the counter up. */
function pile(c: CanvasRenderingContext2D, s: Scene, step: Step) {
  const coming = s.flights.filter((f) => f.bound === step).length;
  const count = Math.max(0, s.waiting[step] - coming);
  const rows = [3, 3, 2, 2];
  let row = 0;
  let col = 0;
  for (let i = 0; i < count; i++) {
    const across = rows[row] ?? 2;
    dumpling(
      c,
      PILES[step] + (col - (across - 1) / 2) * 25,
      COUNTER - 13 - row * 23,
      step === 'steamer',
    );
    if (++col >= across) {
      row += 1;
      col = 0;
    }
  }
}

function troubleSign(c: CanvasRenderingContext2D, step: Step) {
  const x = PLACES[step];
  const words = { cook: 'Achoo!', steamer: 'Lid stuck!', helper: 'Yawn… zz' }[step];
  c.setLineDash([9, 7]);
  c.lineWidth = 3;
  c.strokeStyle = '#ff6b5b';
  c.beginPath();
  c.roundRect(x - 72, 140, 144, 178, 14);
  c.stroke();
  c.setLineDash([]);
  box(c, x - 66, 96, 132, 34, '#ff6b5b', 17);
  c.fillStyle = '#2b0d0d';
  c.font = 'bold 19px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText(words, x, 120);
  if (step === 'cook') {
    for (const [dx, dy] of [
      [34, 204],
      [48, 222],
      [58, 196],
    ]) {
      disc(c, x + dx, dy, 7, 'rgba(255,255,255,0.75)');
    }
  }
}

function spare(c: CanvasRenderingContext2D, at: Point) {
  box(c, at.x - 17, at.y - 12, 34, 34, '#b48ae0', 12);
  disc(c, at.x, at.y - 22, 13, '#f0c49b');
  disc(c, at.x - 5, at.y - 24, 2, '#3b2b2b');
  disc(c, at.x + 5, at.y - 24, 2, '#3b2b2b');
  c.fillStyle = '#d5dbff';
  c.font = '13px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('Spare helper', at.x + 62, at.y + 8);
}

function guest(c: CanvasRenderingContext2D, s: Scene) {
  const x = MOUTH.x;
  const gulp = s.face === 'eating' ? 4 : 0;
  disc(c, x, 225, 118 + gulp, ['#2b8d8a', '#2fa39b', '#35b7a8', '#42d0b8'][s.filled]);
  // The bud on top, on its stalk.
  line(c, { x, y: 108 - gulp }, { x: x + 6, y: 84 - gulp }, 5, '#2b7a6a');
  c.shadowColor = '#ffe39a';
  c.shadowBlur = 16;
  disc(c, x + 7, 76 - gulp, 11, '#ffe39a');
  c.shadowBlur = 0;
  // Headband.
  c.beginPath();
  c.arc(x, 225, 104 + gulp, Math.PI * 1.22, Math.PI * 1.78);
  c.lineWidth = 18;
  c.lineCap = 'butt';
  c.strokeStyle = '#e0483d';
  c.stroke();

  const ink = '#14303a';
  for (const side of [-1, 1]) {
    const eye = { x: x + side * 40, y: 182 };
    if (s.face === 'full') {
      c.beginPath();
      c.arc(eye.x, eye.y + 5, 13, Math.PI * 1.15, Math.PI * 1.85);
      c.lineWidth = 5;
      c.strokeStyle = ink;
      c.stroke();
      continue;
    }
    disc(c, eye.x, eye.y, s.face === 'eating' ? 13 : 9, ink);
    if (s.face === 'eating') disc(c, eye.x + 4, eye.y - 4, 4, '#fff');
    if (s.face === 'droopy') {
      // Heavy lids.
      box(c, eye.x - 12, eye.y - 14, 24, 13, '#247471', 2);
      line(c, { x: eye.x - 12, y: eye.y - 1 }, { x: eye.x + 12, y: eye.y - 1 }, 4, ink);
    }
  }
  if (s.face === 'eating') disc(c, x, MOUTH.y, 22, '#4a1620');
  else {
    c.beginPath();
    if (s.face === 'full') c.arc(x, MOUTH.y - 16, 30, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (s.face === 'droopy') c.arc(x, MOUTH.y + 16, 20, 1.25 * Math.PI, 1.75 * Math.PI);
    else c.arc(x, MOUTH.y - 6, 14, 0.25 * Math.PI, 0.75 * Math.PI);
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.strokeStyle = ink;
    c.stroke();
  }
  c.fillStyle = '#d5dbff';
  c.font = '14px system-ui, sans-serif';
  c.textAlign = 'center';
  if (s.face === 'droopy' && s.clock % 3 < 1) c.fillText('grrrowl', x - 60, 300);

  c.fillStyle = '#d5dbff';
  c.font = '16px system-ui, sans-serif';
  c.fillText('Tummy', x, 362);
  box(c, x - 115, 372, 230, 24, '#191240', 12);
  if (s.tummy > 0) box(c, x - 112, 375, Math.max(18, 224 * s.tummy), 18, '#ffb347', 9);
}

/** A string of lanterns, five of which light for each course filled. */
function lanternString(c: CanvasRenderingContext2D, s: Scene) {
  for (let i = 0; i < 15; i++) {
    const x = 34 + i * 63.6;
    const y = 30 + Math.sin((i / 14) * Math.PI * 3) * 8;
    const lit = i < s.filled * 5;
    if (lit) {
      c.shadowColor = '#ffb347';
      c.shadowBlur = 18;
    }
    box(c, x - 9, y - 10, 18, 22, lit ? '#ffb347' : '#4a4178', 8);
    c.shadowBlur = 0;
  }
}

function townsfolk(c: CanvasRenderingContext2D, clock: number) {
  for (const [i, colour] of ['#e58aa4', '#e8c35a', '#8fd07a', '#8aa6e8'].entries()) {
    const x = 160 + i * 110;
    const hop = Math.abs(Math.sin(clock * 6 + i)) * 16;
    box(c, x - 12, GROUND - 26 - hop, 24, 30, colour, 10);
    disc(c, x, GROUND - 34 - hop, 11, '#f0c49b');
  }
}
