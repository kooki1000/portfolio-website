/* One-Spark Fireworks: shells drift about a patch of night sky, the visitor strikes one spark and
   the bursts carry it from shell to shell. The town stays drawn, dimmed, behind it. */
import Phaser from 'phaser';
import type { SoundName } from '../data/sound.ts';
import { SPARK } from '../data/spark.ts';
import { climb } from '../logic/pitch.ts';
import { random } from '../logic/random.ts';
import { COLOURS, SparkRules, type Burst } from '../logic/spark.ts';

/** The sky moves on by this much at a time, so a round plays the same on every screen. */
const STEP = 1000 / 60;

const { width: WIDTH, height: HEIGHT } = SPARK.sky;
const FRAME = SPARK.frame;

/** The shells' paper, each with the colour of its burst. */
const TINTS = [0xffd064, 0xff9c6c, 0x90e8ff, 0xf8a6c2, 0xa8e890] as const;
/** How many arms a burst has. */
const ARMS = 14;

/** A shell, seven pixels round: o outline, c paper, w shine. */
const SHELL = ['..ooo..', '.owcco.', 'owwccco', 'ocwccco', 'occccco', '.occco.', '..ooo..'];

export interface SparkHooks {
  /** Whether the game must wait, as when its window is too small. */
  away(): boolean;
  /** Whether to leave out what only moves for show. */
  calm(): boolean;
  sound(name: SoundName, pitch?: number): void;
  /** Where the sky's top left goes on a screen of this size, in art pixels. */
  place(width: number, height: number): { x: number; y: number };
  /** Another shell has gone off. */
  changed(lit: number): void;
  /** Enough have gone off in one go to earn the stamp. */
  reached(): void;
  over(lit: number): void;
}

export class SparkScene extends Phaser.Scene {
  private rules!: SparkRules;
  private sky!: Phaser.GameObjects.Container;
  private shells: Phaser.GameObjects.Image[] = [];
  private bursts!: Phaser.GameObjects.Graphics;
  private marks!: Phaser.GameObjects.Graphics;
  /** The pointer, in art pixels from the middle of the screen. */
  private aimed: { x: number; y: number } | null = null;
  private owed = 0;
  private clock = 0;
  private counted = 0;
  private told = false;

  constructor(private readonly hooks: SparkHooks) {
    super('spark');
  }

  create() {
    this.add.rectangle(0, 0, 8000, 8000, 0x1a1040, 0.68);
    this.pictures();
    this.sky = this.add.container(0, 0);
    this.bursts = this.add.graphics();
    this.marks = this.add.graphics();
    this.sky.add([this.add.image(-FRAME, -FRAME, 'spark-sky').setOrigin(0), this.bursts]);
    this.shells = Array.from({ length: SPARK.shells }, (_, i) =>
      this.add.image(0, 0, `spark-shell${i % COLOURS}`).setOrigin(0),
    );
    this.sky.add([...this.shells, this.marks]);
    this.events.once('shutdown', () => (this.aimed = null));
    this.reset();
  }

  /** Fill the sky with a new round's shells. */
  reset(seed = Math.floor(Math.random() * 2 ** 32)) {
    this.rules = new SparkRules(SPARK, seed);
    this.owed = this.counted = 0;
    this.told = false;
    this.draw();
    this.hooks.changed(0);
  }

  /** Move the unstruck spark to (x, y), in art pixels from the middle of the screen. */
  aim(x: number, y: number) {
    this.aimed = { x, y };
  }

  /** Strike the spark at (x, y), measured likewise. A click beside the sky does not use it up. */
  press(x: number, y: number) {
    this.aim(x, y);
    this.strike(x - this.sky.x, y - this.sky.y);
  }

  update(_time: number, delta: number) {
    this.centre();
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

  /** Strike the spark at (x, y), measured from the top left of the sky. */
  strike(x: number, y: number) {
    if (this.rules.strike(x, y)) this.hooks.sound('strike');
    this.draw();
  }

  state() {
    return {
      phase: this.rules.phase,
      lit: this.rules.lit,
      shells: this.rules.shells.map(({ x, y, lit }) => ({ x, y, lit })),
      /** The top left of the sky on the screen, in art pixels from the screen's top left. */
      sky: {
        x: this.sky.x - Math.floor(-this.scale.width / 2),
        y: this.sky.y - Math.floor(-this.scale.height / 2),
      },
    };
  }

  /* The workings. */

  /** Put the middle of the screen at (0, 0). */
  private centre() {
    this.cameras.main.setScroll(
      Math.floor(-this.scale.width / 2),
      Math.floor(-this.scale.height / 2),
    );
  }

  private tick() {
    const seconds = STEP / 1000;
    this.clock += seconds;
    const { rules } = this;
    rules.step(seconds);
    if (rules.lit !== this.counted) {
      const short = this.counted < SPARK.goal;
      this.counted = rules.lit;
      // A step higher with each, and round again.
      this.hooks.sound('burst', climb('E5', rules.lit % 6));
      this.hooks.changed(rules.lit);
      if (short && rules.won) this.hooks.reached();
    }
    if (rules.phase === 'done' && !this.told) {
      this.told = true;
      this.hooks.sound('done');
      this.hooks.over(rules.lit);
    }
  }

  private draw() {
    this.centre();
    const at = this.hooks.place(this.scale.width, this.scale.height);
    this.sky.setPosition(
      at.x + Math.floor(-this.scale.width / 2),
      at.y + Math.floor(-this.scale.height / 2),
    );
    const calm = this.hooks.calm();
    this.marks.clear();
    this.rules.shells.forEach((shell, i) => {
      const x = Math.round(shell.x);
      const y = Math.round(shell.y);
      this.shells[i].setPosition(x - 3, y - 3).setVisible(!shell.lit);
      if (shell.lit) return;
      // The fuse, with a spark that flickers at its tip.
      const bright = !calm && Math.floor(this.clock * 4 + i) % 3 === 0;
      this.marks
        .fillStyle(0x6a4030)
        .fillRect(x, y - 4, 1, 1)
        .fillStyle(bright ? 0xffffff : 0xffe39a)
        .fillRect(x + 1, y - 5, 1, 1);
    });
    this.bursts.clear();
    for (const burst of this.rules.bursts) this.drawBurst(burst);
    this.drawSpark();
  }

  /** A faint disc that shows how far the burst reaches, under arms of falling sparks. */
  private drawBurst(burst: Burst) {
    const { grow, hold, fade } = SPARK;
    const fading = Math.max(0, burst.age - grow - hold) / fade;
    const left = Math.max(0, 1 - fading);
    const reach = burst.reach * Math.min(1, burst.age / grow);
    const x = Math.round(burst.x);
    const y = Math.round(burst.y);
    const tint = TINTS[burst.colour];
    const g = this.bursts;
    g.fillStyle(tint, 0.1 * left);
    const r = Math.round(reach);
    for (let row = -r; row <= r; row++) {
      // Kept inside the frame.
      if (y + row < 0 || y + row >= HEIGHT) continue;
      const half = Math.floor(Math.sqrt(r * r - row * row));
      const from = Math.max(0, x - half);
      g.fillRect(from, y + row, Math.min(WIDTH, x + half + 1) - from, 1);
    }
    const dot = (dx: number, dy: number, colour: number) => {
      const px = Math.round(x + dx);
      const py = Math.round(y + dy + fading * 5);
      if (px < 0 || py < 0 || px > WIDTH - 2 || py > HEIGHT - 2) return;
      g.fillStyle(colour, left).fillRect(px, py, 2, 2);
    };
    for (let arm = 0; arm < ARMS; arm++) {
      // Turned by where it went off, so that neighbours don't line up.
      const angle = (arm / ARMS) * Math.PI * 2 + burst.x + burst.y;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      for (let d = 5; d < reach - 5; d += 6) dot(cos * d, sin * d, tint);
      if (reach > 4) dot(cos * (reach - 3), sin * (reach - 3), 0xffffff);
    }
  }

  /** The spark still in hand: a ring as far as it will reach. */
  private drawSpark() {
    if (this.rules.phase !== 'ready' || !this.aimed) return;
    const x = Math.round(this.aimed.x - this.sky.x);
    const y = Math.round(this.aimed.y - this.sky.y);
    if (x < 0 || y < 0 || x > WIDTH || y > HEIGHT) return;
    const g = this.marks.fillStyle(0xfff4c0, 0.85);
    const dots = 56;
    for (let i = 0; i < dots; i++) {
      const angle = (i / dots) * Math.PI * 2;
      const px = Math.round(x + Math.cos(angle) * SPARK.spark);
      const py = Math.round(y + Math.sin(angle) * SPARK.spark);
      if (px >= 0 && py >= 0 && px < WIDTH && py < HEIGHT) g.fillRect(px, py, 1, 1);
    }
    g.fillStyle(0xffffff)
      .fillRect(x, y - 3, 1, 7)
      .fillRect(x - 3, y, 7, 1)
      .fillStyle(0xffd064)
      .fillRect(x - 1, y - 1, 3, 3);
  }

  /** Paint the sky and the shells, once. They are kept for later rounds. */
  private pictures() {
    if (this.textures.exists('spark-sky')) return;
    const css = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`;
    const paint = (key: string, width: number, height: number) => {
      const texture = this.textures.createCanvas(key, width, height)!;
      const context = texture.getContext();
      const box = (x: number, y: number, w: number, h: number, colour: string) => {
        context.fillStyle = colour;
        context.fillRect(x, y, w, h);
      };
      return { texture, box };
    };

    TINTS.forEach((tint, i) => {
      const { texture, box } = paint(`spark-shell${i}`, 7, 7);
      const colours: Record<string, string> = { o: '#2a1c30', c: css(tint), w: '#ffffff' };
      SHELL.forEach((row, y) =>
        Array.from(row).forEach((key, x) => key !== '.' && box(x, y, 1, 1, colours[key])),
      );
      texture.refresh();
    });

    // A wooden frame around the sky.
    const [wide, high] = [WIDTH + FRAME * 2, HEIGHT + FRAME * 2];
    const { texture, box } = paint('spark-sky', wide, high);
    box(0, 0, wide, high, '#2a1c30');
    box(1, 1, wide - 2, high - 2, '#8c5c44');
    box(2, 2, wide - 4, 1, '#c89068');
    box(FRAME - 2, FRAME - 2, WIDTH + 4, HEIGHT + 4, '#2a1c30');
    const sky = (x: number, y: number, w: number, h: number, colour: string) =>
      box(x + FRAME, y + FRAME, w, h, colour);
    // Bands of colour, blended with ordered dithering.
    const bands = ['#161040', '#201850', '#2c2060', '#3a2a6c', '#4a3478', '#62407e'];
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < HEIGHT; y++) {
      const depth = (y / HEIGHT) * (bands.length - 1);
      const above = Math.floor(depth);
      for (let x = 0; x < WIDTH; x++) {
        const mix = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
        sky(x, y, 1, 1, bands[depth - above > mix ? above + 1 : above]);
      }
    }
    const draw = random(3);
    const whole = (below: number) => Math.floor(draw() * below);
    for (let i = 0; i < 60; i++) sky(whole(WIDTH), whole(HEIGHT - 30), 1, 1, '#8c84c0');
    // The town's roofs along the bottom.
    for (let x = 0; x < WIDTH;) {
      const wide = 18 + whole(18);
      const high = 7 + whole(10);
      const top = HEIGHT - high;
      sky(x, top, Math.min(wide, WIDTH - x), high, '#221838');
      for (let row = 0; row < 6; row++) {
        const inset = (5 - row) * 2;
        const from = Math.max(0, x - 2 + inset);
        const to = Math.min(WIDTH, x + wide + 2 - inset);
        if (to > from) sky(from, top - 6 + row, to - from, 1, '#2c2048');
      }
      if (draw() < 0.7 && x + wide / 2 + 3 < WIDTH)
        sky(x + (wide >> 1) - 1, top + 2, 3, 3, '#ffd068');
      x += wide;
    }
    texture.refresh();
  }
}
