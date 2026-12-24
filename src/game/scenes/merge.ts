/* Lantern Merge: paper lanterns dropped onto a little table. Two alike join into a bigger one, and
   the biggest floats off into the sky. The town stays drawn, dimmed, behind it. */
import Phaser from 'phaser';
import { MERGE } from '../data/merge.ts';
import type { SoundName } from '../data/sound.ts';
import { TOWN } from '../data/town.ts';
import { MergeRules } from '../logic/merge.ts';
import { climb } from '../logic/pitch.ts';

/** The physics moves on by this much at a time, so a round plays the same on every screen. */
const STEP = 1000 / 60;

/* The middle of the screen is (0, 0). */
const LEFT = -MERGE.table.width / 2;
const RIGHT = MERGE.table.width / 2;
const TOP = -68;
const BOTTOM = TOP + MERGE.table.height;
/** Where the lantern in hand hangs. */
const HELD = TOP - 23;
const LINE = TOP + MERGE.line;
const WALL = 20;

/** How near to spilling, out of 1, before the table is heard to warn, and how often it then does. */
const WARN_FROM = 0.15;
const WARN_EVERY = 0.5;

const radius = (size: number) => (TOWN.sprites[`merge${size}`][2] - 1) / 2;

export interface MergeHooks {
  /** Whether the game must wait, as when its window is too small. */
  away(): boolean;
  /** Whether to leave out what only moves for show. */
  calm(): boolean;
  sound(name: SoundName, pitch?: number): void;
  /** The score or the lantern that comes next has changed. */
  changed(score: number, next: number): void;
  /** A lantern of the top size flew off, which earns the stamp. */
  flew(): void;
  over(score: number): void;
}

interface Lantern {
  size: number;
  body: MatterJS.BodyType;
  image: Phaser.GameObjects.Image;
  /** Seconds since it was made. */
  age: number;
}

export class MergeScene extends Phaser.Scene {
  private rules!: MergeRules;
  private readonly lanterns = new Map<number, Lantern>();
  private flying: Phaser.GameObjects.Image[] = [];
  private touching: [number, number][] = [];
  private held!: Phaser.GameObjects.Image;
  private guide!: Phaser.GameObjects.Graphics;
  private line!: Phaser.GameObjects.Graphics;
  private aimed = 0;
  private wait = 0;
  private owed = 0;
  private told = false;
  /** Seconds until the next warning, while one is due. */
  private warning = 0;

  constructor(private readonly hooks: MergeHooks) {
    super({ key: 'merge', physics: { matter: { autoUpdate: false, gravity: { x: 0, y: 1 } } } });
  }

  create() {
    this.table();
    this.line = this.add.graphics().setDepth(3);
    this.guide = this.add.graphics().setDepth(1);
    this.held = this.add.image(0, 0, 'atlas', 'merge0').setOrigin(0).setDepth(2);
    const walls = { isStatic: true, friction: 0.2 };
    this.matter.add.rectangle(0, BOTTOM + WALL / 2, MERGE.table.width + WALL * 2, WALL, walls);
    this.matter.add.rectangle(LEFT - WALL / 2, 0, WALL, 600, walls);
    this.matter.add.rectangle(RIGHT + WALL / 2, 0, WALL, 600, walls);
    // Two that still rest against each other after a step are joined too.
    for (const event of ['collisionstart', 'collisionactive']) {
      this.matter.world.on(event, ({ pairs }: { pairs: MatterJS.IPair[] }) => {
        for (const pair of pairs) {
          const { bodyA, bodyB } = pair as unknown as Record<string, MatterJS.BodyType>;
          this.touching.push([bodyA.id, bodyB.id]);
        }
      });
    }
    // Leaving takes the physics and the pictures with it, so only the lists are left to empty.
    this.events.once('shutdown', () => {
      this.lanterns.clear();
      this.flying = [];
      this.touching = [];
    });
    this.reset();
  }

  /** Clear the table and begin a round. */
  reset(seed = Math.floor(Math.random() * 2 ** 32)) {
    this.clear();
    this.rules = new MergeRules(MERGE, seed);
    this.aimed = 0;
    this.wait = this.owed = this.warning = 0;
    this.told = false;
    this.draw();
    this.hooks.changed(0, this.rules.next);
  }

  /** Move the lantern in hand over x, measured from the middle of the screen. */
  aim(x: number) {
    this.aimed = x;
  }

  drop(x: number) {
    this.aim(x);
    if (this.rules.over || this.wait > 0) return;
    const size = this.rules.take();
    this.spawn(size, this.over(size), HELD);
    this.hooks.sound('drop');
    this.wait = MERGE.pause;
    this.draw();
    this.hooks.changed(this.rules.score, this.rules.next);
  }

  update(_time: number, delta: number) {
    this.cameras.main.setScroll(
      Math.floor(-this.scale.width / 2),
      Math.floor(-this.scale.height / 2),
    );
    if (this.hooks.away()) return;
    // A long gap, such as after switching tabs, is not made up.
    this.owed = Math.min(this.owed + delta, STEP * 4);
    for (; this.owed >= STEP; this.owed -= STEP) this.tick();
    this.draw();
  }

  /* For the browser tests. */

  advance(seconds: number) {
    for (let t = 0; t < seconds; t += STEP / 1000) this.tick();
    this.draw();
  }

  /** Put a lantern of this size in hand. */
  give(size: number) {
    this.rules.current = size;
    this.draw();
  }

  state() {
    return {
      score: this.rules.score,
      over: this.rules.over,
      sizes: [...this.lanterns.values()].map((lantern) => lantern.size),
    };
  }

  /* The workings. */

  /** Where over the table a lantern of this size hangs, as near to the aim as the sides allow. */
  private over(size: number) {
    const r = radius(size);
    return Phaser.Math.Clamp(this.aimed, LEFT + r, RIGHT - r);
  }

  private spawn(size: number, x: number, y: number, speed = { x: 0, y: 0 }) {
    const body = this.matter.add.circle(x, y, radius(size), {
      restitution: 0.1,
      friction: 0.1,
      frictionStatic: 0.3,
      frictionAir: 0.008,
    });
    this.matter.body.setVelocity(body, speed);
    const image = this.add.image(0, 0, 'atlas', `merge${size}`).setOrigin(0).setDepth(2);
    this.lanterns.set(body.id, { size, body, image, age: 0 });
  }

  private remove({ body, image }: Lantern) {
    this.matter.world.remove(body);
    image.destroy();
    this.lanterns.delete(body.id);
  }

  private clear() {
    for (const lantern of this.lanterns.values()) this.remove(lantern);
    for (const image of this.flying) image.destroy();
    this.flying = [];
    this.touching = [];
  }

  private tick() {
    const seconds = STEP / 1000;
    this.wait = Math.max(0, this.wait - seconds);
    for (const image of this.flying) image.y -= 34 * seconds;
    this.flying = this.flying.filter((image) => {
      if (image.y > -this.scale.height) return true;
      image.destroy();
      return false;
    });
    if (this.rules.over) return;
    this.matter.step(STEP);
    this.join();
    let above = false;
    for (const lantern of this.lanterns.values()) {
      lantern.age += seconds;
      const top = lantern.body.position.y - radius(lantern.size);
      if (lantern.age > MERGE.settle && top < LINE) above = true;
    }
    this.rules.watch(seconds, above);
    this.warn(seconds);
    if (this.rules.over && !this.told) {
      this.told = true;
      this.hooks.sound('spill');
      this.hooks.over(this.rules.score);
    }
  }

  /** Knock while the pile is over the line, for a player whose eyes are on the next lantern. */
  private warn(seconds: number) {
    if (this.rules.over || this.rules.danger < WARN_FROM) {
      this.warning = 0;
      return;
    }
    this.warning -= seconds;
    if (this.warning > 0) return;
    this.warning = WARN_EVERY;
    this.hooks.sound('warn');
  }

  /** Make one lantern of every two alike that touched. */
  private join() {
    for (const [first, second] of this.touching) {
      const a = this.lanterns.get(first);
      const b = this.lanterns.get(second);
      if (!a || !b) continue;
      const made = this.rules.join(a.size, b.size);
      if (!made) continue;
      const between = (from: { x: number; y: number }, to: { x: number; y: number }) => ({
        x: (from.x + to.x) / 2,
        y: (from.y + to.y) / 2,
      });
      const at = between(a.body.position, b.body.position);
      const speed = between(a.body.velocity, b.body.velocity);
      this.remove(a);
      this.remove(b);
      this.pop(at.x, at.y, radius(made.size));
      if (made.flies) {
        this.fly(made.size, at.x, at.y);
        this.hooks.sound('flight');
        this.hooks.flew();
      } else {
        this.spawn(made.size, at.x, at.y, speed);
        // A bigger lantern rings higher.
        this.hooks.sound('join', climb('A4', made.size - 1));
      }
      this.hooks.changed(this.rules.score, this.rules.next);
    }
    this.touching = [];
  }

  /** A short flash where two lanterns became one. */
  private pop(x: number, y: number, r: number) {
    if (this.hooks.calm()) return;
    const flash = this.add.circle(x, y, r, 0xfff4c0, 0.6).setDepth(4);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.5,
      duration: 260,
      onComplete: () => flash.destroy(),
    });
  }

  private fly(size: number, x: number, y: number) {
    const r = radius(size);
    const image = this.add
      .image(Math.round(x - r), Math.round(y - r), 'atlas', `merge${size}`)
      .setOrigin(0)
      .setDepth(5);
    this.flying.push(image);
  }

  private draw() {
    for (const { body, image, size } of this.lanterns.values()) {
      const r = radius(size);
      image.setPosition(Math.round(body.position.x - r), Math.round(body.position.y - r));
    }
    const { current, over, danger } = this.rules;
    const r = radius(current);
    const x = Math.round(this.over(current));
    const ready = !over && this.wait === 0;
    this.held
      .setFrame(`merge${current}`)
      .setPosition(x - r, HELD - r)
      .setVisible(ready);
    this.guide.clear();
    if (ready) {
      this.guide.fillStyle(0xfff0cc, 0.45);
      for (let y = HELD + r + 3; y < BOTTOM - 2; y += 7) this.guide.fillRect(x, y, 1, 3);
    }
    // The line the pile must stay under. It grows bright as the table comes close to spilling.
    this.line.clear().fillStyle(0xf07858, 0.55 + danger * 0.45);
    const thick = danger > 0 ? 2 : 1;
    for (let at = LEFT; at < RIGHT; at += 10) this.line.fillRect(at + 2, LINE, 6, thick);
  }

  /** The dimmed town, and the table the lanterns are stacked on. */
  private table() {
    this.add.rectangle(0, 0, 4000, 4000, 0x1a1040, 0.68);
    const wood = this.add.graphics();
    const box = (x: number, y: number, w: number, h: number) =>
      wood
        .fillStyle(0x2a1c30)
        .fillRect(x, y, w, h)
        .fillStyle(0x8c5c44)
        .fillRect(x + 1, y + 1, w - 2, h - 2);
    // Solid, so that nobody standing in the town behind shows through it.
    wood.fillStyle(0x191238).fillRect(LEFT, TOP, MERGE.table.width, MERGE.table.height);
    box(LEFT - 6, TOP - 4, 6, MERGE.table.height + 4);
    box(RIGHT, TOP - 4, 6, MERGE.table.height + 4);
    box(LEFT - 8, BOTTOM, MERGE.table.width + 16, 8);
  }
}
