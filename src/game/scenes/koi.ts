/* Greedy Koi: fishing from the deck into a bucket, while a turtle waits its chance to tip it over.
   The rules decide each cast at once; what is drawn here only shows it. The town stays drawn,
   dimmed, behind it. */
import Phaser from 'phaser';
import sheetUrl from '../../assets/game/koi.png?url';
import art from '../data/koi-art.json';
import { KOI } from '../data/koi.ts';
import type { SoundName } from '../data/sound.ts';
import { KoiRules } from '../logic/koi.ts';
import { climb } from '../logic/pitch.ts';

export interface KoiState {
  banked: number;
  bucket: number;
  /** Buckets not yet banked or tipped. */
  left: number;
  /** How cross the turtle is, from 0 up. */
  mood: number;
}

/** What has just happened, with how many koi it moved. */
export type KoiNews = { kind: 'caught' | 'tipped' | 'kept'; count: number };

export interface KoiHooks {
  /** Whether the game must wait, as when its window is too small. */
  away(): boolean;
  /** Whether to leave out what only moves for show. */
  calm(): boolean;
  sound(name: SoundName, pitch?: number): void;
  /** Koi have been banked, which counts toward the score and the stamp at once. */
  kept(banked: number): void;
  /** A cast or a bank is being shown, and the next one has to wait. */
  busy(busy: boolean): void;
  /** What the screen should now say, once it has been shown. */
  changed(state: KoiState, news: KoiNews | null): void;
  over(banked: number): void;
  /** The foot of the pond is this far down the screen, in CSS pixels. */
  laid(foot: number): void;
}

interface Point {
  x: number;
  y: number;
}

/** A place on the pond picture. The middle of the screen is (0, 0). */
const at = (x: number, y: number): Point => ({ x: x - 84, y: y - 70 });
/** How far below the middle of the screen the pond ends. */
const FOOT = at(0, art.pond[3]).y;

const ROD_HAND = at(69, 110);
const ROD_TIP = at(82, 84);
const BUCKET = at(83, 97);
const KEEP = at(116, 101);
/** The turtle keeps its distance from an empty bucket, and creeps up on a full one. */
const FAR = at(114, 12);
const NEAR = at(96, 72);
/** Where the float rests between casts. */
const REST = at(90, 56);

/** How long each thing takes to show, in seconds. Shorter and still when motion is reduced. */
const THROW = 0.22;
const CATCH = 0.4;
const TIP = 0.75;
const KEEPING = 0.5;
const STILL = 0.25;

/** The koi that swim for show: [colour, x, y, how far to each side, speed, start]. */
const SWIMMERS: [string, number, number, number, number, number][] = [
  ['o', 44, 30, 22, 0.55, 0],
  ['w', 98, 44, 30, 0.4, 2],
  ['g', 40, 62, 18, 0.7, 4],
  ['r', 126, 56, 16, 0.5, 1],
  ['o', 66, 84, 34, 0.35, 5],
];

interface Show {
  time: number;
  length: number;
  /** Draw it part way, with `t` from 0 to 1. */
  step(t: number): void;
  done(): void;
}

export class KoiScene extends Phaser.Scene {
  private rules!: KoiRules;
  private show: Show | null = null;
  private shown: KoiState = { banked: 0, bucket: 0, left: KOI.buckets, mood: 0 };
  private turtle!: Phaser.GameObjects.Image;
  private bucket!: Phaser.GameObjects.Image;
  private keep!: Phaser.GameObjects.Image;
  private bobber!: Phaser.GameObjects.Image;
  private tackle!: Phaser.GameObjects.Graphics;
  private swimmers: Phaser.GameObjects.Image[] = [];
  private leaping: Phaser.GameObjects.Image[] = [];
  private float: Point = REST;
  private elapsed = 0;
  /** Whether the turtle is on its way to the bucket, so that the showing moves it. */
  private rushing = false;
  private rigged: number | null = null;

  constructor(private readonly hooks: KoiHooks) {
    super({ key: 'koi' });
  }

  preload() {
    this.load.image('koi', sheetUrl);
  }

  create() {
    const sheet = this.textures.get('koi');
    for (const [name, [x, y, width, height]] of Object.entries(art)) {
      if (!sheet.has(name)) sheet.add(name, 0, x, y, width, height);
    }
    const put = (point: Point, frame: string, depth: number) =>
      this.add.image(point.x, point.y, 'koi', frame).setOrigin(0).setDepth(depth);

    this.add.rectangle(0, 0, 4000, 4000, 0x1a1040, 0.68);
    put(at(0, 0), 'pond', 1);
    this.swimmers = SWIMMERS.map(([colour]) =>
      put(at(0, 0), `koi-${colour}0`, 2).setOrigin(0.5).setAlpha(0.82),
    );
    this.turtle = put(FAR, 'turtle-calm0', 3);
    this.tackle = this.add.graphics().setDepth(4);
    this.bobber = put(REST, 'bobber', 5).setOrigin(0.5);
    // The visitor, seen from behind, with the rod out over the water.
    const feet = at(64, 122);
    this.add.image(feet.x, feet.y, 'chars', 'hero-1-0').setOrigin(0.5, 1).setDepth(6);
    this.bucket = put(BUCKET, 'bucket0', 6);
    this.keep = put(KEEP, 'keep0', 6);
    this.events.once('shutdown', () => {
      this.show = null;
      this.rushing = false;
      this.leaping = [];
    });
    this.reset();
  }

  /** Begin a round. */
  reset(seed = Math.floor(Math.random() * 2 ** 32)) {
    for (const image of this.leaping) image.destroy();
    this.leaping = [];
    this.show = null;
    this.rushing = false;
    this.float = REST;
    this.rigged = null;
    this.rules = new KoiRules(KOI, seed);
    this.hooks.busy(false);
    this.publish(null);
    this.draw();
  }

  cast() {
    if (!this.ready) return;
    const catches = this.rules.cast(this.rigged ?? undefined);
    this.rigged = null;
    if (!catches) return;
    const calm = this.hooks.calm();
    const spot = at(
      Phaser.Math.Between(50, 104),
      // High enough to clear the deck, low enough to clear the turtle.
      Phaser.Math.Between(40, 68),
    );
    const from = calm ? spot : ROD_TIP;
    this.hooks.sound('cast');
    this.run(
      calm ? STILL : THROW,
      (t) => {
        this.float = { ...between(from, spot, t) };
        if (!calm) this.float.y -= Math.sin(t * Math.PI) * 16;
      },
      () => {
        this.float = spot;
        this.hooks.sound('plop');
        if (catches.turtle) this.tip(spot, catches.lost);
        else this.land(spot);
      },
    );
  }

  bank() {
    if (!this.ready) return;
    const count = this.rules.bank();
    if (!count) return;
    this.hooks.sound('bank');
    this.hooks.kept(this.rules.banked);
    const news: KoiNews = { kind: 'kept', count };
    if (this.hooks.calm()) {
      this.run(STILL, undefined, () => this.settle(news));
      return;
    }
    const fish = Array.from({ length: Math.min(count, 5) }, (_, i) =>
      this.leap(i).setVisible(false),
    );
    this.bucket.setFrame('bucket0');
    this.run(
      KEEPING,
      (t) => {
        fish.forEach((image, i) => {
          // One after another, over the side of the tub.
          const along = Phaser.Math.Clamp(t * 1.5 - i * 0.1, 0, 1);
          const to = { x: KEEP.x + 17, y: KEEP.y + 6 };
          const point = between({ x: BUCKET.x + 11, y: BUCKET.y + 6 }, to, along);
          image
            .setPosition(Math.round(point.x), Math.round(point.y - Math.sin(along * Math.PI) * 26))
            .setVisible(along > 0 && along < 1);
        });
      },
      () => this.settle(news),
    );
  }

  update(_time: number, delta: number) {
    this.cameras.main.setScroll(
      Math.floor(-this.scale.width / 2),
      Math.floor(-this.scale.height / 2),
    );
    this.hooks.laid((FOOT - Math.floor(-this.scale.height / 2)) * this.scale.zoom);
    if (this.hooks.away()) return;
    // A long gap, such as after switching tabs, is not made up.
    this.tick(Math.min(delta, 50) / 1000);
    this.draw();
  }

  /* For the browser tests. */

  advance(seconds: number) {
    for (let t = 0; t < seconds; t += 1 / 60) this.tick(1 / 60);
    this.draw();
  }

  /** Decide the next cast: 0 brings the turtle, if it can come, and 1 a koi. */
  rig(roll: number) {
    this.rigged = roll;
  }

  state() {
    const { banked, bucket, left } = this.rules;
    return { banked, bucket, left, busy: !!this.show };
  }

  /* The workings. */

  private get ready() {
    return !!this.rules && !this.show && !this.rules.over;
  }

  /** The koi on the line leaps into the bucket. */
  private land(spot: Point) {
    const count = this.rules.bucket;
    const news: KoiNews = { kind: 'caught', count };
    this.hooks.sound('catch');
    if (this.hooks.calm()) {
      this.settle(news);
      return;
    }
    const fish = this.leap(Phaser.Math.Between(0, 3));
    this.run(
      CATCH,
      (t) => {
        const to = { x: BUCKET.x + 11, y: BUCKET.y + 6 };
        const point = between(spot, to, t);
        this.float = between(spot, REST, t);
        fish.setPosition(Math.round(point.x), Math.round(point.y - Math.sin(t * Math.PI) * 30));
        fish.setFlipX(to.x < spot.x);
      },
      () => this.settle(news),
    );
  }

  /** The turtle rushes in, over goes the bucket and the koi swim off. */
  private tip(spot: Point, lost: number) {
    const news: KoiNews = { kind: 'tipped', count: lost };
    this.hooks.sound('tip');
    if (this.hooks.calm()) {
      this.run(STILL, undefined, () => this.settle(news));
      this.bucket.setFrame('bucket-tipped');
      return;
    }
    const from = { x: this.turtle.x, y: this.turtle.y };
    const beside = { x: BUCKET.x + 16, y: BUCKET.y - 12 };
    const fish = Array.from({ length: Math.min(lost, 5) }, (_, i) =>
      this.leap(i).setVisible(false),
    );
    this.rushing = true;
    this.run(
      TIP,
      (t) => {
        // In for the first third, and back out of the way at the end.
        const near = Math.min(1, t * 3);
        const point = between(from, beside, near);
        this.turtle
          .setPosition(Math.round(point.x), Math.round(point.y))
          .setFrame(`turtle-cross${Math.floor(t * 12) % 2}`);
        this.float = between(spot, REST, t);
        if (near < 1) return;
        this.bucket.setFrame('bucket-tipped');
        const along = (t - 1 / 3) * 1.5;
        fish.forEach((image, i) => {
          const to = at(48 + i * 16, 76 - (i % 2) * 14);
          const swim = between({ x: BUCKET.x + 8, y: BUCKET.y + 6 }, to, along);
          image
            .setPosition(Math.round(swim.x), Math.round(swim.y - Math.sin(along * Math.PI) * 18))
            .setFlipX(to.x < BUCKET.x)
            .setVisible(true);
        });
      },
      () => this.settle(news),
    );
  }

  private leap(colour: number) {
    const image = this.add
      .image(BUCKET.x + 11, BUCKET.y + 6, 'koi', `koi-${'orgw'[colour % 4]}0`)
      .setDepth(8);
    this.leaping.push(image);
    return image;
  }

  private run(length: number, step: ((t: number) => void) | undefined, done: () => void) {
    this.hooks.busy(true);
    this.show = { time: 0, length, step: step ?? (() => {}), done };
  }

  private tick(seconds: number) {
    this.elapsed += seconds;
    const { show } = this;
    if (!show) return;
    show.time += seconds;
    show.step(Math.min(1, show.time / show.length));
    if (show.time < show.length) return;
    this.show = null;
    show.done();
  }

  /** Put away what only moved for the showing, and say what came of it. */
  private settle(news: KoiNews) {
    for (const image of this.leaping) image.destroy();
    this.leaping = [];
    this.float = REST;
    this.rushing = false;
    this.publish(news);
    this.hooks.busy(false);
    if (this.rules.over) this.hooks.over(this.rules.banked);
  }

  private publish(news: KoiNews | null) {
    const { banked, bucket, left, mood } = this.rules;
    // Heard as well as seen, a step higher each time.
    if (news && mood > this.shown.mood) this.hooks.sound('huff', climb('A3', mood - 1));
    this.shown = { banked, bucket, left, mood };
    this.hooks.changed(this.shown, news);
    this.bucket.setFrame(`bucket${Math.min(bucket, 6)}`);
    this.keep.setFrame(`keep${Math.min(5, Math.ceil(banked / 3))}`);
    // The turtle's distance shows the odds: the closer it is, the likelier it strikes.
    const danger = this.rules.risk / KOI.risk[KOI.risk.length - 1];
    const point = between(FAR, NEAR, danger);
    this.turtle.setPosition(Math.round(point.x), Math.round(point.y));
  }

  private draw() {
    if (!this.rules) return;
    const calm = this.hooks.calm();
    const time = calm ? 0 : this.elapsed;
    this.swimmers.forEach((image, i) => {
      const [colour, x, y, reach, speed, start] = SWIMMERS[i];
      const phase = time * speed + start;
      const point = at(x + Math.sin(phase) * reach, y + Math.sin(phase * 2) * 3);
      image
        .setPosition(Math.round(point.x), Math.round(point.y))
        .setFlipX(Math.cos(phase) < 0)
        .setFrame(`koi-${colour}${calm ? 0 : Math.floor(time * 3 + i) % 2}`);
    });
    if (!this.rushing) {
      const cross = this.shown.mood >= 2 ? 'cross' : 'calm';
      this.turtle.setFrame(`turtle-${cross}${calm ? 0 : Math.floor(time * 2) % 2}`);
    }
    const bob = !this.show && !calm && Math.floor(time * 2.5) % 2 ? 1 : 0;
    const float = { x: Math.round(this.float.x), y: Math.round(this.float.y) + bob };
    this.bobber.setPosition(float.x, float.y);
    this.tackle.clear();
    dots(this.tackle, ROD_HAND, ROD_TIP, 0x2a1c30, 2);
    dots(this.tackle, ROD_HAND, ROD_TIP, 0xc89058, 1);
    dots(this.tackle, ROD_TIP, float, 0xf4efd8, 1, 0.8);
  }
}

const between = (from: Point, to: Point, t: number): Point => {
  const along = Phaser.Math.Clamp(t, 0, 1);
  return { x: from.x + (to.x - from.x) * along, y: from.y + (to.y - from.y) * along };
};

/** A line in whole art pixels, so that it stays as crisp as the rest. */
function dots(
  graphics: Phaser.GameObjects.Graphics,
  from: Point,
  to: Point,
  colour: number,
  size: number,
  alpha = 1,
) {
  const steps = Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)));
  graphics.fillStyle(colour, alpha);
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    graphics.fillRect(
      Math.round(from.x + (to.x - from.x) * t),
      Math.round(from.y + (to.y - from.y) * t),
      size,
      size,
    );
  }
}
