/* Wish Lanterns: from the hilltop, the visitor pulls back and lets a sky lantern go, and the wind
   carries it up past the wish tags. The town stays drawn, dimmed, behind it. */
import Phaser from 'phaser';
import glowUrl from '../../assets/game/wish-glow.png?url';
import lanternUrl from '../../assets/game/wish-lantern.png?url';
import skyUrl from '../../assets/game/wish-sky.png?url';
import tagUrl from '../../assets/game/wish-tag.png?url';
import type { SoundName } from '../data/sound.ts';
import { WISH } from '../data/wish.ts';
import { climb } from '../logic/pitch.ts';
import {
  launch,
  notches,
  preview,
  STEP,
  windAt,
  WishRules,
  type Point,
  type Tag,
} from '../logic/wish.ts';

/* The middle of the screen is (0, 0), and the middle of the sky. */
const HALF = { x: WISH.sky.width / 2, y: WISH.sky.height / 2 };
/** Where the feet of whoever stands on the hill are. */
const GROUND = 92;
/** Seconds after a lantern has gone before the next is in hand. */
const PAUSE = 0.35;

export interface WishHooks {
  /** Whether the game must wait, as when its window is too small. */
  away(): boolean;
  /** Whether to leave out what only moves for show. */
  calm(): boolean;
  sound(name: SoundName, pitch?: number): void;
  /** The score, the tags caught or the lanterns left have changed. */
  changed(score: number, caught: number, left: number): void;
  /** Enough tags were caught in this round for the stamp. */
  won(): void;
  over(score: number, caught: number): void;
}

interface Hung {
  tag: Tag;
  image: Phaser.GameObjects.Image;
  /** Its place in the string under the lantern that caught it, or -1. */
  carried: number;
}

export class WishScene extends Phaser.Scene {
  /** Not there until the pictures have loaded. */
  private rules: WishRules | null = null;
  private hung: Hung[] = [];
  private lantern!: Phaser.GameObjects.Image;
  private glow!: Phaser.GameObjects.Image;
  private air!: Phaser.GameObjects.Graphics;
  private aim!: Phaser.GameObjects.Graphics;
  /** The pull being made, from where it began to where the pointer is now. */
  private pulled: Point | null = null;
  /** The furthest notch of this pull that has been heard. */
  private notch = 0;
  private wait = 0;
  private owed = 0;
  private elapsed = 0;
  private won = false;
  private told = false;

  constructor(private readonly hooks: WishHooks) {
    super('wish');
  }

  preload() {
    this.load.image('wish-sky', skyUrl);
    this.load.image('wish-tag', tagUrl);
    this.load.image('wish-glow', glowUrl);
    this.load.spritesheet('wish-lantern', lanternUrl, { frameWidth: 17, frameHeight: 22 });
  }

  create() {
    this.add.rectangle(0, 0, 4000, 4000, 0x1a1040, 0.68);
    this.add.image(0, 0, 'wish-sky');
    this.air = this.add.graphics().setDepth(1);
    // The visitor holds the lantern up, and the girl who runs the game watches.
    this.add
      .image(-8, GROUND - 24, 'chars', 'hero-1-0')
      .setOrigin(0)
      .setDepth(2);
    this.add
      .image(16, GROUND - 24, 'chars', 'wisher-2-0')
      .setOrigin(0)
      .setDepth(2);
    this.aim = this.add.graphics().setDepth(4);
    this.glow = this.add.image(0, 0, 'wish-glow').setDepth(5);
    this.lantern = this.add.image(0, 0, 'wish-lantern', 0).setDepth(6);
    // Leaving takes the pictures with it, so only the lists are left to empty.
    this.events.once('shutdown', () => {
      this.hung = [];
      this.rules = null;
      this.pulled = null;
    });
    this.reset();
  }

  /** Hang a fresh sky and begin a round. */
  reset(seed = Math.floor(Math.random() * 2 ** 32)) {
    for (const { image } of this.hung) image.destroy();
    this.rules = new WishRules(WISH, seed);
    this.hung = this.rules.tags.map((tag) => ({
      tag,
      // The tag's middle is below its string.
      image: this.add
        .image(tag.x, tag.y, 'wish-tag')
        .setOrigin(0.5, 10 / 17)
        .setDepth(3),
      carried: -1,
    }));
    this.pulled = null;
    this.wait = this.owed = this.notch = 0;
    this.won = this.told = false;
    this.draw();
    this.report();
  }

  /** Show a pull as it is made, or put it away with null. */
  pull(by: Point | null) {
    this.pulled = by;
    if (!by) this.notch = 0;
    // Nothing to draw while the last lantern is still going.
    if (!by || this.wait > 0 || !this.rules?.ready) return;
    const notch = notches(WISH, by);
    if (notch <= this.notch) return;
    this.notch = notch;
    this.hooks.sound('stretch', climb('D4', (notch - 1) * 2));
  }

  /** Let go of the pull. A short one lets nothing go. */
  release(by: Point) {
    this.pulled = null;
    this.notch = 0;
    if (this.wait > 0 || !this.rules?.release(by)) return;
    this.hooks.sound('launch');
    this.report();
    this.draw();
  }

  update(_time: number, delta: number) {
    this.cameras.main.setScroll(
      Math.floor(-this.scale.width / 2),
      Math.floor(-this.scale.height / 2),
    );
    if (this.hooks.away()) return;
    // A long gap, such as after switching tabs, is not made up.
    const step = STEP * 1000;
    this.owed = Math.min(this.owed + delta, step * 4);
    for (; this.owed >= step; this.owed -= step) this.tick();
    this.draw();
  }

  /* For the browser tests. */

  advance(seconds: number) {
    for (let t = 0; t < seconds; t += STEP) this.tick();
    this.draw();
  }

  state() {
    const { rules } = this;
    return {
      score: rules?.score ?? 0,
      caught: rules?.caught ?? 0,
      left: rules?.left ?? WISH.lanterns,
      flying: !!rules?.flight,
      over: !!rules?.over,
    };
  }

  /* The workings. */

  private report() {
    const { score, caught, left } = this.rules!;
    this.hooks.changed(score, caught, left);
  }

  private tick() {
    const { rules } = this;
    if (!rules) return;
    this.elapsed += STEP;
    this.wait = Math.max(0, this.wait - STEP);
    if (rules.flight) {
      const flying = rules.flight;
      const caught = rules.step();
      for (const tag of caught) {
        const hung = this.hung.find((h) => h.tag === tag)!;
        hung.carried = flying.caught - caught.length + caught.indexOf(tag);
        this.sparkle(tag.x, tag.y);
      }
      if (caught.length) {
        // Each further tag on one flight rings a step higher.
        this.hooks.sound('tag', climb('D6', Math.min(flying.caught - 1, 7)));
        this.report();
        if (rules.stamped && !this.won) {
          this.won = true;
          this.hooks.won();
        }
      }
      // The lantern has left the sky, and takes its tags with it.
      if (!rules.flight) {
        this.wait = PAUSE;
        for (const hung of this.hung) {
          if (hung.carried >= 0) hung.image.setVisible(false);
          hung.carried = -1;
        }
      }
    }
    if (rules.over && !this.told) {
      this.told = true;
      this.hooks.over(rules.score, rules.caught);
    }
  }

  private draw() {
    const { rules } = this;
    if (!rules) return;
    const calm = this.hooks.calm();
    const { flight } = rules;
    const ready = !flight && rules.ready && this.wait === 0;
    // In hand, the lantern gives a little with the pull.
    const give = ready && this.pulled ? this.clamped(this.pulled) : { x: 0, y: 0 };
    const at = flight ?? { x: WISH.start.x + give.x * 0.15, y: WISH.start.y + give.y * 0.15 };
    const [x, y] = [Math.round(at.x), Math.round(at.y)];
    const flicker = calm ? 0 : Math.floor(this.elapsed * 4) % 2;
    this.lantern.setFrame(flicker).setPosition(x + 0.5, y);
    this.glow.setPosition(x, y);
    for (const thing of [this.lantern, this.glow]) thing.setVisible(!!flight || ready);
    // A lantern leaving the sky is not drawn over its frame or beyond.
    const out = Math.abs(x) > HALF.x - 8 || y < -HALF.y + 11;
    if (out) for (const thing of [this.lantern, this.glow]) thing.setVisible(false);
    this.hung.forEach(({ tag, image, carried }, i) => {
      if (carried >= 0) {
        // Strung below the lantern, one a little further down than the last.
        const to = { x: at.x + (carried % 2 ? 4 : -3), y: at.y + 18 + carried * 4 };
        const ease = calm ? 1 : 0.2;
        image.x += (to.x - image.x) * ease;
        image.y += (to.y - image.y) * ease;
        image.setVisible(!out && Math.abs(image.x) < HALF.x - 4 && image.y > -HALF.y + 10);
      } else if (!tag.caught) {
        const sway = calm ? 0 : Math.round(Math.sin(this.elapsed * 2 + i * 1.7));
        image.setPosition(tag.x + sway, tag.y);
      }
    });
    this.drawWind(rules, calm);
    this.drawAim(ready ? rules : null);
  }

  private clamped({ x, y }: Point): Point {
    const k = Math.min(1, WISH.pull.max / (Math.hypot(x, y) || 1));
    return { x: x * k, y: y * k };
  }

  /** The string of the pull, and dots along the first of the flight it would give. */
  private drawAim(rules: WishRules | null) {
    const aim = this.aim.clear();
    if (!rules) return;
    if (!this.pulled) {
      // Until the first lantern has gone, a knob draws itself down and back to show the pull.
      if (rules.left === WISH.lanterns) {
        const k = this.hooks.calm() ? 1 : Math.min(1, (this.elapsed % 1.6) / 1.1);
        this.drawString({ x: -14 * k, y: 30 * k });
      }
      return;
    }
    if (!launch(WISH, this.pulled)) return;
    this.drawString(this.clamped(this.pulled));
    const dots = preview(WISH, rules.winds, this.pulled);
    dots.forEach((dot, i) => {
      if (Math.abs(dot.x) > HALF.x - 2 || dot.y < -HALF.y + 2) return;
      aim
        .fillStyle(0xfff8d0, 0.95 - (0.65 * i) / dots.length)
        .fillRect(Math.round(dot.x) - 1, Math.round(dot.y) - 1, 2, 2);
    });
  }

  /** A dotted string from the lantern's place to a knob at the end of the pull. */
  private drawString(pull: Point) {
    const { x, y } = WISH.start;
    for (let k = 0.2; k < 0.9; k += 0.17) {
      const [dx, dy] = [Math.round(x + pull.x * k), Math.round(y + pull.y * k)];
      this.aim
        .fillStyle(0x191240)
        .fillRect(dx - 1, dy - 1, 4, 4)
        .fillStyle(0xf4efd8)
        .fillRect(dx, dy, 2, 2);
    }
    const end = { x: Math.round(x + pull.x), y: Math.round(y + pull.y) };
    this.aim
      .fillStyle(0x191240)
      .fillRect(end.x - 2, end.y - 2, 5, 5)
      .fillStyle(0xf4efd8)
      .fillRect(end.x - 1, end.y - 1, 3, 3);
  }

  /** Streaks that drift with each layer of wind, and arrows that show which way it blows. */
  private drawWind(rules: WishRules, calm: boolean) {
    const air = this.air.clear();
    const layers = [-HALF.y, ...WISH.wind.parts, WISH.start.y - 8];
    rules.winds.forEach((speed, layer) => {
      const top = layers[layer];
      const height = layers[layer + 1] - top;
      if (!calm) {
        air.fillStyle(0xd8d0ff, 0.28);
        for (let i = 0; i < 5; i++) {
          // Spread evenly down the layer, and by an uneven step across it.
          const y = Math.round(top + ((i + 0.5) / 5) * height);
          const wind = windAt(WISH, rules.winds, y);
          const length = 4 + (((i * 7 + layer * 3) % 5) + 1);
          const room = WISH.sky.width - length;
          const x = (((i * 67 + layer * 41 + this.elapsed * wind) % room) + room) % room;
          air.fillRect(Math.round(x - HALF.x), y, length, 1);
        }
      }
      // One to three arrows, by strength, at the side the wind comes from.
      const strength = Math.abs(speed);
      const arrows = strength < 9 ? 1 : strength < 19 ? 2 : 3;
      const way = Math.sign(speed);
      const middle = Math.round(top + height / 2);
      air.fillStyle(0xffe39a, 0.8);
      for (let i = 0; i < arrows; i++) {
        const tip = way > 0 ? -HALF.x + 8 + i * 5 : HALF.x - 9 - i * 5;
        for (let k = 0; k < 3; k++) {
          air.fillRect(tip - way * k, middle - k, 1, 1).fillRect(tip - way * k, middle + k, 1, 1);
        }
      }
    });
  }

  /** A short glint where a tag was caught. */
  private sparkle(x: number, y: number) {
    if (this.hooks.calm()) return;
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const spark = this.add.rectangle(x + dx * 3, y + dy * 3, 2, 2, 0xfff4c0).setDepth(7);
      this.tweens.add({
        targets: spark,
        x: x + dx * 12,
        y: y + dy * 12,
        alpha: 0,
        duration: 360,
        onComplete: () => spark.destroy(),
      });
    }
  }
}
