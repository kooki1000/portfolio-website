/* A page for trying the dumpling stall before its art is drawn. It runs the real rules, so that what
   is tuned here carries over to the game. Built with "npm run build:stall". */
import { STALL } from '../../src/game/data/stall.ts';
import {
  coursesFilled,
  StallRules,
  STEPS,
  type CardKey,
  type StallEvent,
  type Step,
} from '../../src/game/logic/stall.ts';
import {
  BENCH,
  COUNTER,
  draw,
  GROUND,
  HAND,
  HEIGHT,
  MOUTH,
  PILES,
  PLACES,
  SPOTS,
  WIDTH,
  type Crumb,
  type Flight,
  type Scene,
} from './draw.ts';

const CARDS: Record<CardKey, { name: string; does: string }> = {
  secondSteamer: { name: 'Second steamer', does: 'Another basket on the fire' },
  bigSteamer: { name: 'Big steamer', does: 'A far wider basket' },
  tray: { name: 'Serving tray', does: 'For the helper to carry with' },
  closer: { name: 'Move the steamer closer', does: 'Less walking for the helper' },
  secondCook: { name: 'Second cook', does: 'Another pair of hands for dough' },
};

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = el<HTMLCanvasElement>('canvas');
const context = canvas.getContext('2d')!;
const overlay = el('overlay');
const message = el('message');
const cardRow = el('cards');
const bell = el<HTMLButtonElement>('ring');

let rules = new StallRules(STALL, Date.now());
/** The card whose spot is glowing, and whether the spare helper is picked up. */
let chosen: CardKey | null = null;
let held = false;
/** Dumplings the guest has caught, which lags the rules by the time one is in the air. */
let caught = 0;
let flights: Flight[] = [];
let crumbs: Crumb[] = [];
let pops: Scene['pops'] = [];
/** Each step's own rhythm while nothing runs. */
const idle: Record<Step, number> = { cook: 0, steamer: 0, helper: 0 };
let gulp = 0;
let clock = 0;
/** Set once a ring has ended, until its last dumpling has landed and the result has been shown. */
let ending: { event: StallEvent; wait: number } | null = null;
let spareAt = { ...BENCH };
/* What to tell the maker of the game about this try. */
let began = 0;
let rings = STALL.courses.map(() => 0);

const percent = (element: HTMLElement, x: number, y: number) => {
  element.style.left = `${(x / WIDTH) * 100}%`;
  element.style.top = `${(y / HEIGHT) * 100}%`;
};

function button(className: string, label: string, act: () => void) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.setAttribute('aria-label', label);
  element.addEventListener('click', act);
  return element;
}

/* The places on the stage that can be clicked. */
const spots = new Map<CardKey, HTMLButtonElement>();
for (const card of Object.keys(SPOTS) as CardKey[]) {
  const spot = button('spot', CARDS[card].name, () => {
    if (rules.placed.includes(card)) {
      if (rules.takeBack(card)) say('');
    } else if (chosen === card) {
      rules.place(card);
      chosen = null;
    }
    refresh();
  });
  percent(spot, SPOTS[card].x, SPOTS[card].y);
  spots.set(card, spot);
}
const stations = new Map<Step, HTMLButtonElement>();
for (const step of STEPS) {
  const station = button('station', `Send the spare helper to the ${step}`, () => {
    if (!held || !rules.send(step)) return;
    held = false;
    refresh();
  });
  percent(station, PLACES[step], 240);
  stations.set(step, station);
}
const spare = button('spare', 'Spare helper', () => {
  held = !held;
  refresh();
});
el('spots').append(...stations.values(), ...spots.values(), spare);

function say(words: string) {
  message.textContent = words;
}

function pick(card: CardKey) {
  if (rules.placed.includes(card)) {
    rules.takeBack(card);
    chosen = null;
    say('');
  } else if (rules.placed.length >= rules.now.picks) {
    say(
      rules.now.picks === 1
        ? 'Click it again to take it back.'
        : 'Two changes at most. Click one to take it back.',
    );
  } else {
    chosen = chosen === card ? null : card;
    say('');
  }
  refresh();
  if (chosen) spots.get(chosen)!.focus();
}

/** Bring the buttons and windows up to date. */
function refresh() {
  const { now, course, phase } = rules;
  const choosing = phase === 'choosing' && !ending;
  el('course').textContent = `Course ${course + 1} of ${STALL.courses.length}`;

  const left = STALL.rings - rules.rung;
  const ringsBox = el('rings');
  ringsBox.setAttribute('aria-label', `${left} rings left`);
  ringsBox.innerHTML = Array.from(
    { length: STALL.rings },
    (_, i) => `<span class="bell${i >= left ? ' used' : ''}">🔔</span>`,
  ).join('');

  const earned = rules.lanterns.reduce((sum, n) => sum + n, 0);
  const lanterns = el('lanterns');
  lanterns.setAttribute('aria-label', `${earned} of 9 lanterns`);
  lanterns.innerHTML = rules.lanterns
    .map(
      (n) =>
        `<span class="group">${[1, 2, 3]
          .map((i) => `<span class="lantern${i <= n ? ' lit' : ''}"></span>`)
          .join('')}</span>`,
    )
    .join('');

  if (now.cards.length) {
    cardRow.replaceChildren(
      ...now.cards.map((card) => {
        const placed = rules.placed.includes(card);
        const element = button(
          `card${placed ? ' placed' : ''}${chosen === card ? ' chosen' : ''}`,
          `${CARDS[card].name}${placed ? ', in use' : ''}`,
          () => pick(card),
        );
        element.innerHTML = `${CARDS[card].name}<small>${placed ? 'In use. Click to take back.' : CARDS[card].does}</small>`;
        element.disabled = !choosing;
        element.dataset.card = card;
        return element;
      }),
    );
  } else {
    const note = document.createElement('p');
    note.textContent = 'No cards tonight. You have a spare helper: click them, then a step.';
    cardRow.replaceChildren(note);
  }

  for (const [card, spot] of spots) {
    const offered = chosen === card && choosing;
    const filled = rules.placed.includes(card);
    spot.classList.toggle('offered', offered);
    spot.classList.toggle('filled', filled);
    spot.textContent = filled ? '✕' : '';
    spot.disabled = !choosing;
    spot.setAttribute(
      'aria-label',
      filled ? `Take back: ${CARDS[card].name}` : `Put here: ${CARDS[card].name}`,
    );
  }
  const night = !!now.trouble;
  spare.hidden = !night;
  spare.classList.toggle('held', held);
  for (const station of stations.values()) {
    station.hidden = !night || !held;
    station.classList.toggle('offered', held);
  }
  bell.disabled = !choosing;
}

function ring() {
  if (ending || !rules.ring()) return;
  chosen = null;
  caught = 0;
  flights = [];
  crumbs = [];
  rings[rules.course] += 1;
  say('');
  refresh();
}
bell.addEventListener('click', ring);

/** Begin a course. */
function begin(course: number) {
  rules.start(course);
  chosen = null;
  held = false;
  caught = 0;
  flights = [];
  crumbs = [];
  ending = null;
  spareAt = { ...BENCH };
  say('');
  show(null);
  refresh();
}

/** Put a window over the stall, with its buttons, or take it away. */
function show(
  content: string | null,
  buttons: [string, () => void][] = [],
  clear = false,
  notes = '',
) {
  overlay.hidden = content === null;
  if (content === null) return;
  overlay.classList.toggle('clear', clear);
  const box = document.createElement('div');
  box.className = 'window';
  box.setAttribute('role', 'alertdialog');
  box.innerHTML = content;
  const row = document.createElement('div');
  row.className = 'row';
  for (const [label, act] of buttons) {
    const go = button('go', label, act);
    go.textContent = label;
    row.append(go);
  }
  box.append(row);
  if (notes) box.insertAdjacentHTML('beforeend', `<p class="notes">${notes}</p>`);
  overlay.replaceChildren(box);
  row.querySelector('button')?.focus({ preventScroll: true });
}

function intro() {
  show(
    `<h2>The dumpling stall</h2>
     <p>A very big guest has arrived. They’re hungry.</p>
     <p>The dumpling stall can’t keep up. Find what’s slow and fix it.</p>
     <p>Feed them, and let the festival begin.</p>`,
    [
      [
        'To the stall',
        () => {
          began = Date.now();
          rings = rings.map(() => 0);
          begin(0);
        },
      ],
    ],
  );
}

el('how').addEventListener('click', () => {
  if (!overlay.hidden) return;
  show(
    `<h2>How to play</h2>
     <ul>
       <li>Click a card, then the glowing spot where it goes. Click it again to take it back.</li>
       <li>Ring the bell. The stall runs for ${STALL.run} seconds.</li>
       <li>Fill the guest’s tummy. You have ${STALL.rings} rings at each course.</li>
       <li>With a spare helper: click them, then a step.</li>
     </ul>`,
    [['Back', () => show(null)]],
  );
});

function result(event: StallEvent) {
  if (event.kind === 'filled') {
    const stars = `<p class="big">${'🏮'.repeat(event.lanterns)}</p>`;
    const last = rules.course === STALL.courses.length - 1;
    const next: [string, () => void] =
      last && rules.fed
        ? ['See the festival', festival]
        : ['Next course', () => begin((rules.course + 1) % STALL.courses.length)];
    show(
      `<h2>They’re fed!</h2>${stars}<p>${event.lanterns} of 3 lanterns</p>`,
      [next, ['Play this course again', () => begin(rules.course)]],
      true,
    );
  } else if (rules.phase === 'yawn') {
    show(`<h2>The guest yawns.</h2><p>Still hungry. Have another go at this course.</p>`, [
      ['Start the course again', () => begin(rules.course)],
    ]);
  } else {
    say('Still hungry. Change something, then ring again.');
  }
  refresh();
}

function festival() {
  const earned = rules.lanterns.reduce((sum, n) => sum + n, 0);
  const took = Math.round((Date.now() - began) / 1000);
  show(
    `<h2>The festival begins!</h2>
     <p class="big">🏮🎆🏮</p>
     <p>The Big Guest is full. ${earned} of 9 lanterns.</p>`,
    STALL.courses.map((_, i): [string, () => void] => [
      `Course ${i + 1}: ${'🏮'.repeat(rules.lanterns[i])}`,
      () => begin(i),
    ]),
    true,
    `For the test: played ${Math.floor(took / 60)} min ${took % 60} s. Rings at each course: ${rings.join(', ')}.`,
  );
}

addEventListener('keydown', (event) => {
  if (event.code !== 'Escape') return;
  if (!overlay.hidden && overlay.querySelector('ul')) show(null);
  chosen = null;
  held = false;
  refresh();
});

/** Show what the rules say has happened. */
function follow(events: StallEvent[]) {
  for (const event of events) {
    if (event.kind === 'passed') {
      const { from } = event;
      const flight = (bound: Flight['bound'], raw: boolean) => {
        const start =
          from === 'helper' ? HAND : { x: PLACES[from], y: from === 'cook' ? COUNTER - 14 : 240 };
        const to = bound === 'guest' ? MOUTH : { x: PILES[bound], y: COUNTER - 30 };
        flights.push({
          from: start,
          to,
          along: 0,
          takes: bound === 'guest' ? 0.35 : 0.18,
          bound,
          raw,
        });
      };
      if (from === 'cook') flight('steamer', true);
      else if (from === 'steamer') flight('helper', false);
      else flight('guest', false);
    } else if (event.kind === 'tumbled') {
      const raw = event.before === 'steamer';
      crumbs.push({
        x: PILES[event.before],
        y: COUNTER - 90,
        vx: (Math.random() - 0.5) * 260,
        vy: -80 - Math.random() * 80,
        age: 0,
        raw,
      });
      // The fallen do not fly to the pile as well.
      const landing = flights.findLastIndex((f) => f.bound === event.before);
      if (landing >= 0) flights.splice(landing, 1);
    } else if (event.kind === 'filled' || event.kind === 'missed') {
      held = false;
      ending = { event, wait: 0.9 };
      refresh();
    }
  }
}

function update(seconds: number) {
  clock += seconds;
  if (overlay.hidden) follow(rules.step(seconds));

  for (const step of STEPS) idle[step] = (idle[step] + rules.speed(step) * seconds) % 1;
  for (const flight of flights) flight.along += seconds / flight.takes;
  for (const flight of flights.filter((f) => f.along >= 1 && f.bound === 'guest')) {
    caught += 1;
    gulp = 0.18;
    pops.push({ x: MOUTH.x + 40 + Math.random() * 40, y: MOUTH.y - 10, age: 0 });
    flight.along = 1;
  }
  flights = flights.filter((f) => f.along < 1);
  for (const crumb of crumbs) {
    crumb.age += seconds;
    if (crumb.y >= GROUND - 10 && crumb.vy > 0) continue;
    crumb.vy += 600 * seconds;
    crumb.x += crumb.vx * seconds;
    crumb.y = Math.min(GROUND - 10, crumb.y + crumb.vy * seconds);
  }
  crumbs = crumbs.filter((crumb) => crumb.age < 4).slice(-30);
  for (const pop of pops) pop.age += seconds;
  pops = pops.filter((pop) => pop.age < 0.7);
  gulp -= seconds;

  // Beside the name of the step it is helping.
  const target = rules.spare ? { x: PLACES[rules.spare] - 62, y: BENCH.y } : BENCH;
  const nearer = Math.min(1, seconds * 14);
  spareAt.x += (target.x - spareAt.x) * nearer;
  spareAt.y = target.y;
  percent(spare, spareAt.x, spareAt.y - 6);

  if (ending && !flights.length) {
    ending.wait -= seconds;
    if (ending.wait <= 0) {
      const { event } = ending;
      ending = null;
      result(event);
    }
  }
}

function scene(): Scene {
  const running = rules.phase === 'running';
  const beat = (step: Step) => {
    if (!running) return rules.phase === 'filled' ? 0 : idle[step];
    return step === 'cook' || rules.waiting[step] > 0 ? rules.progress(step) : 0;
  };
  const filled = coursesFilled(rules.lanterns);
  const tummy = Math.min(1, caught / rules.now.target);
  const full = rules.phase === 'filled' && tummy >= 1;
  return {
    beat: { cook: beat('cook'), steamer: beat('steamer'), helper: beat('helper') },
    waiting: rules.waiting,
    cards: rules.placed,
    trouble: rules.trouble,
    spare: rules.now.trouble ? spareAt : null,
    flights,
    crumbs,
    pops,
    face: full
      ? 'full'
      : gulp > 0
        ? 'eating'
        : filled === 0 || (!running && rules.rung > 0)
          ? 'droopy'
          : 'waiting',
    filled,
    tummy,
    left: running ? 1 - rules.time / STALL.run : null,
    clock,
    cheering: full,
  };
}

let last = performance.now();
function frame(now: number) {
  update(Math.min(0.1, (now - last) / 1000));
  last = now;
  draw(context, scene());
  requestAnimationFrame(frame);
}

/* For checking the page by script. */
Object.assign(window, {
  stall: {
    state: () => ({
      course: rules.course,
      phase: rules.phase,
      eaten: rules.eaten,
      caught,
      trouble: rules.trouble,
      lanterns: rules.lanterns,
    }),
    reset: (seed: number) => {
      rules = new StallRules(STALL, seed);
      begin(0);
    },
  },
});

refresh();
intro();
requestAnimationFrame(frame);
