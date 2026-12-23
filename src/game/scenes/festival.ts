/* What the lantern festival puts into the town: lanterns on the water and in the sky, fireworks,
   leaping koi and people out to see it. The garlands over the street are up from the start, and the
   festival lights them. Everything is placed from the time, so that a visitor who wants less motion
   can be given still pictures of the same things. */
import Phaser from 'phaser';
import {
  BRIDGE_LANTERNS,
  FESTIVAL,
  GARLANDS,
  GUESTS,
  HIDDEN_WATER,
  POLE,
  type Guest,
  type ShowKey,
} from '../data/festival.ts';
import { TOWN } from '../data/town.ts';
import { partAtSecond, startOf, type Show } from '../logic/festival.ts';
import { random } from '../logic/random.ts';
import { pool } from './air.ts';
import { OVERHEAD } from './light.ts';

export interface Night {
  /** Seconds into the show, or null when it isn't running. */
  show: number | null;
  /** Whether the town is dressed for the festival. */
  on: boolean;
  /** The parts of the show. */
  parts: Show;
  /** How dark it is: 0 afternoon, 0.5 evening, 1 night. */
  level: number;
  calm: boolean;
  /** The part of the town in view. */
  view: { x: number; y: number; width: number; height: number };
  /** How far the townsfolk have got with hanging the garlands, from 0 to 1. */
  hung: number;
  /** How far the garlands swing to either side, in art pixels. */
  swing: number;
}

/** A lantern that rises into the sky. */
interface Flight {
  /** The second it leaves the ground. */
  born: number;
  x: number;
  y: number;
  /** Art pixels up each second, and how long it is seen. */
  rise: number;
  life: number;
  texture: string;
  phase: number;
}

interface Shot {
  at: number;
  x: number;
  y: number;
  reach: number;
  colour: number;
}

/** Depths, from the water up. All are above the night, so that lights keep their colours. */
const FLOATING = OVERHEAD + 0.25;
const ROPES = OVERHEAD + 0.3;
const HALOS = OVERHEAD + 0.7;
const FLYING = OVERHEAD + 0.8;
const BURSTS = OVERHEAD + 1.5;

const COLOURS = [0xffd064, 0xff9c6c, 0x90e8ff, 0xf8a6c2, 0xa8e890] as const;

/** A lantern on a garland: o outline, b paper, c glow, t tassel. */
const HANGING = [
  '...o...',
  '..ooo..',
  '.obcbo.',
  'obbcbbo',
  'obcccbo',
  'obbcbbo',
  '.obcbo.',
  '..ooo..',
  '...t...',
  '...t...',
];
/** A lantern adrift: a paper box on a little raft. */
const FLOAT = ['.ooooo.', 'opppppo', 'opcccpo', 'opcwcpo', 'opcccpo', '.ooooo.', 'kkkkkkk'];
/** A lantern bound for the sky. */
const PAPER = [
  '..ooooo..',
  '.oppppqo.',
  'oppccppqo',
  'opccccpqo',
  'opccwcpqo',
  'opccccpqo',
  'opccccpqo',
  '.opccpqo.',
  '.oppppqo.',
  '..ooooo..',
  '...fff...',
];
/** A wish tag hung under a lantern. */
const TAG = ['....s....', '....s....', '...ttt...', '...tut...', '...tut...', '...ttt...'];
/** A koi on the leap, head to the right: o outline, a orange, w white, e eye. */
const KOI = [
  '.........oooo....',
  'oo.....ooaawwoo..',
  'oao..ooawwwaaaao.',
  'oaaooaaawwaaaaeao',
  '.oaaaawaaaawwaaao',
  'oaaooaawwaaawwaao',
  'oao..ooaaaaaaaao.',
  'oo.....ooaawwoo..',
  '.........oooo....',
];

const PAPERS = [
  { p: '#ffb457', q: '#e8803c' },
  { p: '#ffdc9c', q: '#f0b060' },
  { p: '#ff8c68', q: '#d85c48' },
];
const TAGS = ['#ffd964', '#f8a6c2', '#90e8ff'];

/** The colours of the looks that festival-goers are dressed from, as tools/art/build.py has them. */
const LOOKS: Record<Guest['base'], { hair: string; shirt: string; pants: string }> = {
  wisher: { hair: '#2a1c30', shirt: '#d86890', pants: '#5a3a6c' },
  auntie: { hair: '#5a3028', shirt: '#c84838', pants: '#5a3a48' },
  uncle: { hair: '#3a3a48', shirt: '#48689c', pants: '#34344c' },
};

/** The stretch of the main street whose lanterns are seen going up, from west to east. */
const HANGING_FROM = 320;
const HANGING_TO = 752;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export class Festivities {
  private built = false;
  private parts: Show = FESTIVAL.show;
  /** Whether the festival's things are out. */
  private dressed = false;
  /** Seconds of festival gone by. It stands still for a visitor who wants less motion. */
  private clock = 0;
  private readonly hung: {
    x: number;
    y: number;
    image: Phaser.GameObjects.Image;
    halo: Phaser.GameObjects.Image;
  }[] = [];
  private floats: { image: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image }[] = [];
  private flights: { image: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image }[] = [];
  private showFlights: Flight[] = [];
  private skyFlights: Flight[] = [];
  private shots: Shot[] = [];
  private bursts!: Phaser.GameObjects.Graphics;
  private burstLights: Phaser.GameObjects.Image[] = [];
  private fish: Phaser.GameObjects.Image[] = [];
  private ripples!: Phaser.GameObjects.Graphics;
  private flash!: Phaser.GameObjects.Rectangle;
  private guests: {
    guest: Guest;
    shadow: Phaser.GameObjects.Graphics;
    image: Phaser.GameObjects.Image;
    lantern: Phaser.GameObjects.Image;
    /** The same lantern again, above the night, so that it shines after dark. */
    flame: Phaser.GameObjects.Image;
    halo: Phaser.GameObjects.Image;
  }[] = [];
  /** The stray firework of a finished show: which one, and where it was put. */
  private stray = { number: -1, x: 0, y: 0 };

  /** The second of the show up to which its fireworks have been heard. */
  private heard = 0;
  /** Where the garlands are in their swinging. */
  private swung = 0;
  private ropes!: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    /** A firework of the show has just opened. */
    private readonly bang: () => void,
  ) {
    this.paint();
    this.outfits();
    this.hangGarlands();
  }

  /** But for the garlands, nothing is made until the festival first comes. */
  update(seconds: number, night: Night) {
    if (night.parts !== this.parts) {
      this.parts = night.parts;
      // What goes up, and when, follows the parts that this show has.
      if (this.built) this.plan();
    }
    this.listen(night.show);
    const dark = Math.max(0, night.level * 2 - 1);
    this.garlands(night, dark);
    if (!night.on) {
      if (this.dressed) this.undress();
      return;
    }
    if (!this.built) this.build();
    this.dressed = true;
    if (!night.calm) this.clock += seconds;
    this.water(night, dark);
    this.sky(night, dark);
    this.fireworks(night, dark);
    this.koi(night);
    this.crowd(night, dark);
    this.flare(night);
  }

  /** Tell of each firework as the show reaches it, whether or not it is shown moving. */
  private listen(show: number | null) {
    const now = show ?? 0;
    if (this.shots.some(({ at }) => at > this.heard && at <= now)) this.bang();
    this.heard = now;
  }

  private build() {
    this.built = true;
    for (let i = 0; i < 22; i++) {
      this.floats.push({
        image: this.scene.add.image(0, 0, 'fest-float').setDepth(FLOATING),
        halo: this.halo(16, '255,190,100'),
      });
    }
    this.plan();
    this.bursts = this.scene.add.graphics().setDepth(BURSTS);
    this.ripples = this.scene.add.graphics().setDepth(FLOATING);
    this.fish = [0, 1].map(() =>
      this.scene.add
        .image(0, 0, 'fest-koi1')
        .setDepth(FLOATING + 0.01)
        .setVisible(false),
    );
    this.flash = this.scene.add
      .rectangle(0, 0, 8000, 8000, 0xfff4d0)
      .setScrollFactor(0)
      .setDepth(OVERHEAD + 3)
      .setVisible(false);
    this.dress();
  }

  /** Put the festival's things away again, as after the opening's glimpse of it. */
  private undress() {
    this.dressed = false;
    this.bursts.clear();
    this.ripples.clear();
    for (const object of [
      this.flash,
      ...this.fish,
      ...this.burstLights,
      ...[...this.floats, ...this.flights].flatMap(({ image, halo }) => [image, halo]),
      ...this.guests.flatMap(({ shadow, image, lantern, flame, halo }) => [
        shadow,
        image,
        lantern,
        flame,
        halo,
      ]),
    ]) {
      object.setVisible(false);
    }
  }

  /* The pictures. */

  private picture(key: string, rows: readonly string[], colours: Record<string, string>) {
    if (this.scene.textures.exists(key)) return;
    const texture = this.scene.textures.createCanvas(key, rows[0].length, rows.length)!;
    const context = texture.getContext();
    rows.forEach((row, y) =>
      Array.from(row).forEach((mark, x) => {
        if (mark === '.') return;
        context.fillStyle = colours[mark];
        context.fillRect(x, y, 1, 1);
      }),
    );
    texture.refresh();
  }

  private paint() {
    const o = '#2a1c30';
    this.picture('fest-red', HANGING, { o, b: '#e0583c', c: '#ffc060', t: '#f0c860' });
    this.picture('fest-gold', HANGING, { o, b: '#f08c3c', c: '#fff0a0', t: '#f0c860' });
    this.picture('fest-dim', HANGING, { o, b: '#8c4c48', c: '#a86050', t: '#8c7440' });
    this.picture('fest-float', FLOAT, {
      o,
      p: '#ff9c48',
      c: '#ffd478',
      w: '#fff8d0',
      k: '#6a4030',
    });
    PAPERS.forEach(({ p, q }, i) => {
      const colours = { o, p, q, c: '#ffe8a0', w: '#fffbe0', f: '#ffd064' };
      this.picture(`fest-paper${i}`, PAPER, colours);
      this.picture(`fest-wish${i}`, [...PAPER, ...TAG], {
        ...colours,
        s: '#e8dcf0',
        t: TAGS[i],
        u: '#8c4c68',
      });
    });
    const koi = { o, a: '#f08c3c', w: '#fff4e8', e: o };
    this.picture('fest-koi1', KOI, koi);
    // Head up and head down, by turning the level one.
    const turned = (clockwise: boolean) =>
      Array.from({ length: KOI[0].length }, (_, row) =>
        KOI.map((_, column) =>
          clockwise ? KOI[KOI.length - 1 - column][row] : KOI[column][KOI[0].length - 1 - row],
        ).join(''),
      );
    this.picture('fest-koi0', turned(false), koi);
    this.picture('fest-koi2', turned(true), koi);
  }

  /** The picture of a pool of light, made once for each size and colour. */
  private pool(r: number, colour: string) {
    const key = `fest-pool ${r} ${colour}`;
    if (!this.scene.textures.exists(key)) this.scene.textures.addCanvas(key, pool(r, colour));
    return key;
  }

  /** A light that shows in the dark, hidden until it is put somewhere. */
  private halo(r: number, colour: string) {
    return this.scene.add
      .image(0, 0, this.pool(r, colour))
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setDepth(HALOS)
      .setVisible(false);
  }

  private show(halo: Phaser.GameObjects.Image, x: number, y: number, alpha: number) {
    halo
      .setPosition(x, y)
      .setAlpha(alpha)
      .setVisible(alpha > 0.01);
  }

  /* The garlands. */

  private hangGarlands() {
    const poles = this.scene.add.graphics().setDepth(POLE.y);
    const ropes = (this.ropes = this.scene.add.graphics());
    const top = POLE.y - POLE.height;
    const hang = (x: number, y: number, i: number) => {
      const image = this.scene.add
        .image(x, y, i % 2 ? 'fest-gold' : 'fest-red')
        .setOrigin(0.5, 0)
        .setData('paper', i % 2 ? 'fest-gold' : 'fest-red');
      const halo = this.halo(16, '255,160,80').setPosition(x, y + 3);
      this.hung.push({ x, y, image, halo });
    };
    for (const [from, to] of GARLANDS) {
      for (const x of [from, to]) {
        poles
          .fillStyle(0x1e1038, 0.34)
          .fillRect(x - 3, POLE.y - 1, 9, 3)
          .fillStyle(0x2a1c30)
          .fillRect(x - 2, top - 2, 5, POLE.height + 2)
          .fillStyle(0x8c5c44)
          .fillRect(x - 1, top - 1, 3, POLE.height)
          .fillStyle(0xf0c860)
          .fillRect(x - 1, top - 3, 3, 2);
      }
      const sag = (x: number) =>
        top + Math.round(Math.sin(((x - from) / (to - from)) * Math.PI) * 6);
      for (let x = from; x <= to; x++) ropes.fillStyle(0x2a1c30).fillRect(x, sag(x), 1, 1);
      const count = Math.round((to - from) / 22);
      for (let i = 0; i < count; i++) {
        const x = Math.round(from + ((i + 0.5) / count) * (to - from));
        hang(x, sag(x), i);
      }
    }
    BRIDGE_LANTERNS.forEach(([x, y], i) => hang(x, y - 4, i >> 1));
  }

  /**
   * The garlands go up lantern by lantern in the opening, and hang unlit, under the night like the
   * rest of the town, until the festival. Then they come alight from west to east, once the view has
   * reached the main street.
   */
  private garlands({ show, calm, on, hung, swing }: Night, dark: number) {
    this.ropes.setDepth(on ? ROPES : POLE.y);
    for (const { x, y, image, halo } of this.hung) {
      const across = Phaser.Math.Clamp((x - 320) / 520, 0, 1);
      const lit = on && (calm || show === null || show > FESTIVAL.glide + across * 1.2);
      // Coloured paper by day; dull while the show has yet to light them.
      image
        .setTexture(!on || lit ? (image.getData('paper') as string) : 'fest-dim')
        .setDepth(on ? ROPES + 0.01 : Math.max(POLE.y, y + 8) + 0.01);
      // When this one goes up, as a share of the hanging. Those outside the stretch are up already.
      const turn =
        x >= HANGING_FROM && x <= HANGING_TO
          ? (x - HANGING_FROM) / (HANGING_TO - HANGING_FROM + 1)
          : -1;
      const up = turn < hung;
      // The newest drops the last few pixels into place.
      const drop = turn < 0 || hung >= 1 ? 0 : Math.round(Math.max(0, 1 - (hung - turn) * 12) * 7);
      const sway = swing ? Math.round(Math.sin(this.swung + x / 17) * swing) : 0;
      image.setPosition(x + sway, y - drop).setVisible(up);
      halo
        .setVisible(up && lit && dark > 0.01)
        .setAlpha(0.6 * dark)
        .setPosition(x + sway, y + 3);
    }
    if (swing) this.swung += 0.22;
  }

  /* The lanterns on the water. */

  private water({ show, calm }: Night, dark: number) {
    const draw = random(11);
    const [cx, cy, rx, ry] = TOWN.pond;
    const t = this.clock;
    this.floats.forEach(({ image, halo }, i) => {
      const onRiver = i < 16;
      let x: number;
      let y: number;
      let hidden: boolean;
      let due: number;
      if (onRiver) {
        const start = (i / 16) * TOWN.w + draw() * 40;
        x = (((start - t * (5 + draw() * 4)) % TOWN.w) + TOWN.w) % TOWN.w;
        y = 464 + draw() * 42;
        hidden = HIDDEN_WATER.some(([from, to]) => x > from && x < to);
        due = i * 0.12;
      } else {
        const angle = ((i - 16) / 6) * Math.PI * 2 + draw() * 0.5 + t * 0.04;
        const out = 0.55 + draw() * 0.3;
        x = cx + Math.cos(angle) * rx * out;
        y = cy + Math.sin(angle) * ry * out;
        hidden = false;
        due = startOf('koi', this.parts) + (i - 16) * 0.12 - 0.6;
      }
      const bob = calm ? 0 : Math.round(Math.sin(t * 2 + i * 1.7) * 0.8);
      // With motion reduced they are all there from the start, like the garlands.
      const there = !hidden && (calm || show === null || show > due);
      image.setPosition(Math.round(x), Math.round(y) + bob).setVisible(there);
      this.show(halo, Math.round(x), Math.round(y) + 1, there ? 0.6 * dark : 0);
    });
  }

  /* The lanterns in the sky. */

  /** Settle where every lantern and firework of the show goes, and the ones that follow it. */
  private plan() {
    this.showFlights = [];
    this.skyFlights = [];
    this.shots = [];
    const draw = random(23);
    const among = (from: number, to: number) => from + draw() * (to - from);
    const lanterns = (
      part: ShowKey,
      after: number,
      count: number,
      spread: number,
      [left, right]: [number, number],
      [top, bottom]: [number, number],
      wish = false,
    ) => {
      const start = startOf(part, this.parts);
      if (start === Infinity) return;
      for (let i = 0; i < count; i++) {
        this.showFlights.push({
          born: start + after + (i / count) * spread,
          x: among(left, right),
          y: among(top, bottom),
          rise: among(18, 32),
          life: among(4.5, 6),
          texture: `fest-${wish ? 'wish' : 'paper'}${i % 3}`,
          phase: among(0, 6),
        });
      }
    };
    lanterns('wish', 0.1, 18, 1.8, [70, 340], [110, 230], true);
    // These rise about the visitor's own big lantern, which Lantern Merge put in the sky.
    lanterns('merge', 0.3, 22, 2.2, [450, 710], [180, 300]);
    lanterns('koi', 0.2, 10, 2.4, [690, 950], [560, 670]);
    lanterns('finale', -0.6, 48, 3.6, [320, 840], [230, 500]);

    const shots = (
      part: ShowKey,
      after: number,
      count: number,
      step: number,
      [left, right]: [number, number],
      [top, bottom]: [number, number],
    ) => {
      const start = startOf(part, this.parts);
      if (start === Infinity) return;
      for (let i = 0; i < count; i++) {
        // Spread along the sky in an order that jumps about, so that two in a row don't overlap.
        const across = ((i * 5) % count) / Math.max(1, count - 1);
        this.shots.push({
          at: start + after + i * step,
          x: Math.round(left + across * (right - left) + among(-12, 12)),
          y: Math.round(among(top, bottom)),
          reach: Math.round(among(32, 48)),
          colour: COLOURS[i % COLOURS.length],
        });
      }
    };
    shots('spark', 0.6, 8, 0.3, [830, 1060], [70, 180]);
    shots('finale', 0.9, 12, 0.26, [390, 760], [215, 320]);

    for (let i = 0; i < 14; i++) {
      this.skyFlights.push({
        born: (i / 14) * 11 + among(0, 1),
        x: among(60, 1090),
        y: among(140, 660),
        rise: among(12, 20),
        life: 7,
        texture: `fest-paper${i % 3}`,
        phase: among(0, 6),
      });
    }
  }

  private sky({ show, calm }: Night, dark: number) {
    let used = 0;
    const place = (flight: Flight, age: number) => {
      if (age < 0 || age > flight.life) return;
      this.flights[used] ??= {
        image: this.scene.add.image(0, 0, flight.texture).setDepth(FLYING),
        halo: this.halo(15, '255,180,90'),
      };
      const { image, halo } = this.flights[used++];
      const x = Math.round(flight.x + Math.sin(age * 1.3 + flight.phase) * 3);
      const y = Math.round(flight.y - flight.rise * age);
      const alpha = Math.min(1, age * 2.5, (flight.life - age) / 1.2);
      image.setTexture(flight.texture).setPosition(x, y).setAlpha(alpha).setVisible(true);
      this.show(halo, x, y, alpha * dark * 0.45);
    };
    if (show === null) {
      for (const flight of this.skyFlights) {
        place(flight, (this.clock + flight.born) % 11);
      }
    } else if (calm) {
      // Still pictures: those of the part being shown, hanging where they would be early on.
      const { key } = partAtSecond(show, this.parts);
      for (const flight of this.showFlights) {
        if (partAtSecond(flight.born + 0.7, this.parts).key === key)
          place(flight, flight.life * 0.3);
      }
    } else {
      for (const flight of this.showFlights) place(flight, show - flight.born);
    }
    for (const { image, halo } of this.flights.slice(used)) {
      image.setVisible(false);
      halo.setVisible(false);
    }
  }

  /* The fireworks. */

  private fireworks({ show, calm, view }: Night, dark: number) {
    this.bursts.clear();
    let used = 0;
    const burst = (shot: Shot, age: number) => {
      const strength = this.burst(shot, age);
      if (!strength) return;
      const tint = rgb(`#${shot.colour.toString(16).padStart(6, '0')}`).join();
      const light = (this.burstLights[used++] ??= this.halo(56, tint));
      light.setTexture(this.pool(56, tint));
      this.show(light, shot.x, shot.y, strength * dark * 0.45);
    };
    if (show === null) {
      // Now and then one more goes up over whatever the visitor is looking at, after dark.
      const number = Math.floor(this.clock / 5);
      if (!calm && dark > 0.5) {
        if (number !== this.stray.number) {
          const draw = random(number);
          this.stray = {
            number,
            x: Math.round(view.x + view.width * (0.2 + draw() * 0.6)),
            y: Math.round(view.y + view.height * (0.14 + draw() * 0.24)),
          };
        }
        const { x, y } = this.stray;
        const shot = { at: 0, x, y, reach: 34, colour: COLOURS[number % COLOURS.length] };
        burst(shot, this.clock - number * 5 - 1);
      }
    } else if (calm) {
      const { key } = partAtSecond(show, this.parts);
      const still = this.shots.filter((shot) => partAtSecond(shot.at, this.parts).key === key);
      // Without their movement, every other one is plenty.
      still.forEach((shot, i) => i % 2 === 0 && burst(shot, 0.55));
    } else {
      for (const shot of this.shots) burst(shot, show - shot.at);
    }
    for (const light of this.burstLights.slice(used)) light.setVisible(false);
  }

  /** Draw one firework at this age in seconds, and give back how bright it is. */
  private burst({ x, y, reach, colour }: Shot, age: number) {
    const g = this.bursts;
    if (age < -0.4 || age > 1.5) return 0;
    if (age < 0) {
      // On its way up.
      const climb = -age / 0.4;
      for (let i = 0; i < 4; i++) {
        g.fillStyle(0xfff4c0, 1 - i * 0.25).fillRect(x, Math.round(y + climb * 44 + i * 3), 1, 2);
      }
      return 0;
    }
    const open = 1 - (1 - Math.min(1, age / 0.45)) ** 3;
    const left = age < 0.7 ? 1 : Math.max(0, 1 - (age - 0.7) / 0.8);
    const drop = Math.max(0, age - 0.45) ** 2 * 9;
    const arms = 20;
    for (let arm = 0; arm < arms; arm++) {
      const angle = (arm / arms) * Math.PI * 2 + x;
      // A bright head, a tail behind it and a white heart.
      for (const [share, size, tint] of [
        [1, 3, colour],
        [0.86, 2, colour],
        [0.72, 1, colour],
        [0.6, 1, colour],
        [0.36, 1, 0xffffff],
      ]) {
        g.fillStyle(tint, left).fillRect(
          Math.round(x + Math.cos(angle) * reach * open * share),
          Math.round(y + Math.sin(angle) * reach * open * share + drop),
          size,
          size,
        );
      }
    }
    return left;
  }

  /* The koi. */

  /** Koi leap from the pond as the show passes it, and every so often afterwards. */
  private koi({ show, calm }: Night) {
    this.ripples.clear();
    for (const fish of this.fish) fish.setVisible(false);
    if (show === null) {
      const number = Math.floor(this.clock / 4.5);
      if (!calm) this.leap(0, number, this.clock - number * 4.5);
    } else if (calm) {
      if (partAtSecond(show, this.parts).key === 'koi')
        for (let i = 0; i < 2; i++) this.leap(i, i + 1, 0.45);
    } else {
      // Two in the air at once, one a little behind the other.
      const since = show - startOf('koi', this.parts) - 0.7;
      for (let i = 0; i < 2; i++) {
        const late = since - i * 0.3;
        if (late < 0) continue;
        const number = Math.floor(late / 1.1);
        this.leap(i, number * 2 + i + 1, late - number * 1.1);
      }
    }
  }

  /** One koi's leap at this age in seconds. Its number settles where. */
  private leap(which: number, number: number, age: number) {
    if (age < 0 || age > 1.4) return;
    const [cx, cy, rx, ry] = TOWN.pond;
    const draw = random(number + 5);
    const way = which ? -1 : 1;
    // Each starts on its own side, far enough out for the two not to meet in the air.
    const x = cx - way * (30 + draw() * rx * 0.3);
    const y = cy + (draw() - 0.3) * ry * 0.8;
    const ripple = (at: number, k: number) => {
      if (k < 0 || k > 1) return;
      const [across, down] = [Math.round(5 + k * 9), Math.round(2 + k * 3)];
      const [px, py] = [Math.round(at), Math.round(y)];
      // Short of its corners, so that the ring looks round.
      this.ripples
        .fillStyle(0xe6dcff, 1 - k)
        .fillRect(px - across + 3, py - down, across * 2 - 6, 1)
        .fillRect(px - across + 3, py + down, across * 2 - 6, 1)
        .fillRect(px - across, py - down + 2, 1, down * 2 - 3)
        .fillRect(px + across, py - down + 2, 1, down * 2 - 3);
    };
    ripple(x, age / 0.5);
    ripple(x + way * 40, (age - 0.9) / 0.5);
    const k = age / 0.9;
    if (k > 1) return;
    this.fish[which]
      .setTexture(`fest-koi${k < 0.3 ? 0 : k < 0.7 ? 1 : 2}`)
      .setFlipX(way < 0)
      .setPosition(Math.round(x + way * 40 * k), Math.round(y - Math.sin(k * Math.PI) * 30))
      .setVisible(true);
  }

  /* The people. */

  /** The festival-goers' pictures: the townsfolk's, in colours of their own. */
  private outfits() {
    const chars = this.scene.textures.get('chars').getSourceImage() as HTMLImageElement;
    GUESTS.forEach((guest, i) => {
      const key = `fest-guest${i}`;
      if (!this.scene.textures.exists(key)) {
        const texture = this.scene.textures.createCanvas(key, 32, 100)!;
        const context = texture.getContext();
        context.drawImage(chars, TOWN.people.indexOf(guest.base) * 32, 0, 32, 100, 0, 0, 32, 100);
        const picture = context.getImageData(0, 0, 32, 100);
        const changes = (['hair', 'shirt', 'pants'] as const).map(
          (part) => [rgb(LOOKS[guest.base][part]), rgb(guest[part])] as const,
        );
        const { data } = picture;
        for (let at = 0; at < data.length; at += 4) {
          const change = changes.find(([was]) => was.every((value, c) => data[at + c] === value));
          if (change) data.set(change[1], at);
        }
        context.putImageData(picture, 0, 0);
        for (let facing = 0; facing < 4; facing++) {
          for (let step = 0; step < 2; step++) {
            texture.add(`${facing}-${step}`, 0, step * 16, facing * 25, 16, 25);
          }
        }
        texture.refresh();
      }
    });
  }

  private dress() {
    GUESTS.forEach((guest, i) => {
      const key = `fest-guest${i}`;
      this.guests.push({
        guest,
        shadow: this.scene.add
          .graphics()
          .fillStyle(0x1e1038, 0.34)
          .fillRect(-6, -1, 13, 3)
          .fillRect(-4, -2, 9, 5),
        image: this.scene.add.image(0, 0, key, '0-0').setOrigin(0),
        lantern: this.scene.add.image(0, 0, i % 2 ? 'fest-gold' : 'fest-red'),
        flame: this.scene.add.image(0, 0, i % 2 ? 'fest-gold' : 'fest-red').setDepth(ROPES),
        halo: this.halo(11, '255,170,90'),
      });
    });
  }

  private crowd({ calm }: Night, dark: number) {
    this.guests.forEach(({ guest, shadow, image, lantern, flame, halo }, i) => {
      let { x, facing = 0 } = guest;
      let step = 0;
      if (guest.to !== undefined) {
        // There and back again, at an easy pace.
        const span = Math.abs(guest.to - guest.x);
        const gone = calm ? 0 : this.clock * (13 + (i % 3) * 2);
        const along = gone % (span * 2);
        const back = along > span;
        const towards = Math.sign(guest.to - guest.x);
        x = guest.x + towards * (back ? span * 2 - along : along);
        facing = towards * (back ? -1 : 1) > 0 ? 3 : 2;
        step = calm ? 0 : Math.floor(gone / 9) % 2;
      }
      const [px, py] = [Math.round(x), guest.y];
      shadow.setPosition(px, py).setDepth(py).setVisible(true);
      image
        .setVisible(true)
        .setPosition(px - 8, py - 24)
        .setFrame(`${facing}-${step}`)
        .setDepth(py);
      const side = facing === 2 ? -8 : 8;
      // Someone seen from behind holds their lantern in front of them, out of sight.
      lantern
        .setVisible(true)
        .setPosition(px + side, py - 7)
        .setDepth(py + (facing === 1 ? -0.1 : 0.1));
      flame
        .setPosition(px + side, py - 7)
        .setAlpha(dark)
        .setVisible(dark > 0.01 && facing !== 1);
      this.show(halo, px + side, py - 7, dark * 0.4);
    });
  }

  /** One short flash as the last volley goes up. */
  private flare({ show, calm }: Night) {
    const age = show === null || calm ? -1 : show - startOf('finale') - 2.2;
    const alpha = age >= 0 && age < 0.5 ? 0.3 * (1 - age / 0.5) : 0;
    this.flash.setAlpha(alpha).setVisible(alpha > 0.01);
  }
}
