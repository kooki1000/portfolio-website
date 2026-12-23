/* What the opening puts into the town for its five scenes: people hanging lanterns, the quake, the Big
   Guest's fall and growling stomach, and dumplings piling up by the stalls. It is all made as the
   opening begins and taken away as it ends. Positions are in art pixels. */
import Phaser from 'phaser';
import { LANDING, type SceneKey } from '../data/opening.ts';
import type { SoundName } from '../data/sound.ts';
import { TOWN } from '../data/town.ts';
import type { Point } from '../logic/collision.ts';
import { heightAt } from '../logic/opening.ts';
import { random } from '../logic/random.ts';
import type { Pose } from './guest.ts';
import { OVERHEAD } from './light.ts';

/** The scene that is on, and how far into it that is. */
export interface Beat {
  key: SceneKey;
  time: number;
}

/** Where the townsfolk stand to hang the lanterns. */
const HANGERS = [346, 410, 664, 728] as const;
const HANGER_Y = 340;
/** The heaps of dumplings: where each stands, and how many are in its bottom row. */
const HEAPS = [
  { x: 768, y: 412, wide: 8, rows: 4 },
  { x: 866, y: 414, wide: 6, rows: 3 },
] as const;
/** Where a thrown dumpling ends: the Big Guest's open mouth. */
const MOUTH = { x: TOWN.guest.x, y: TOWN.guest.y - 24 };
/** Seconds from one thrown dumpling to the next, far too long for someone so hungry. */
const THROW = 1.7;

/** A dumpling: o outline, p dough, q its shaded foot, d the pinches. */
const DUMPLING = [
  '....oo....',
  '..oodpoo..',
  '.opdpdpdo.',
  'oppppppppo',
  'oppppppppo',
  'oqppppppqo',
  '.oqqqqqqo.',
  '..oooooo..',
];

export class OpeningShow {
  private made: Phaser.GameObjects.GameObject[] = [];
  private hangers: {
    x: number;
    image: Phaser.GameObjects.Image;
    shadow: Phaser.GameObjects.Graphics;
    lantern: Phaser.GameObjects.Image;
  }[] = [];
  private heap: Phaser.GameObjects.Image[] = [];
  private thrown!: Phaser.GameObjects.Image;
  /** Marks and dust drawn afresh each frame. */
  private marks!: Phaser.GameObjects.Graphics;
  private fade: Phaser.GameObjects.Rectangle | null = null;
  /** The last moment drawn, so that each sound is heard once as its moment passes. */
  private last: Beat | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hooks: {
      sound(name: SoundName): void;
      /** Stand the dumpling sellers this far from their places. */
      sellers(dx: number): void;
    },
  ) {}

  /** Call every frame, with null while the opening is not running. */
  update(beat: Beat | null, hero: Point, calm: boolean, seconds: number) {
    if (!beat) {
      if (this.last) this.finish(calm);
      this.lift(seconds);
      return;
    }
    if (!this.last) this.build();
    const before = this.last?.key === beat.key ? this.last.time : -1;
    /** Whether this frame is the one in which the scene got to `at`. */
    const reached = (at: number) => before < at && beat.time >= at;
    this.last = { ...beat };
    const { key, time } = beat;

    this.marks.clear();
    this.hang(key, time, calm);
    this.startle(key, time, hero);
    this.land(key, time, calm);
    this.growls(key, time, calm);
    this.pile(key, time, calm);
    // Each scene comes up out of the dark.
    this.fade!.setAlpha(calm ? 0 : Math.max(0, 1 - time / 0.45));

    if (key === 'shake' && (reached(0.4) || reached(2))) this.hooks.sound('rumble');
    if (key === 'arrive') {
      if (reached(calm ? 0 : LANDING)) this.hooks.sound('thud');
      if (reached(2) || reached(3.7)) this.hooks.sound('growl');
    }
    if (key === 'stall' && !calm) {
      for (let at = 0.5; at < 3.8; at += 0.42) if (reached(at)) this.hooks.sound('pop');
    }
  }

  /** The Big Guest in this scene. */
  pose(key: SceneKey, time: number, calm: boolean): Pose {
    switch (key) {
      case 'ready':
      case 'shake':
        return { face: 'droopy', hungry: false, away: true };
      case 'arrive': {
        const height = heightAt(time, calm);
        const since = time - LANDING;
        const squash = calm || since < 0 || since > 0.35 ? 0 : 0.14 * (1 - since / 0.35);
        const growling = (time >= 2 && time < 3) || (time >= 3.7 && time < 4.7);
        // Wide-eyed on the way down, then only hungry.
        const face = height > 0 ? 'gape' : growling ? 'sigh' : 'droopy';
        return { face, hungry: time >= 2, height, squash };
      }
      case 'stall': {
        const turn = time % THROW;
        const face = calm ? 'droopy' : turn < 0.75 ? 'gape' : turn < 1.15 ? 'bright' : 'droopy';
        return { face, hungry: face === 'droopy' };
      }
      case 'feed':
        return {
          face: 'full',
          hungry: false,
          height: calm ? 0 : Math.round(Math.abs(Math.sin(time * 4.5)) * 5),
        };
    }
  }

  private keep<T extends Phaser.GameObjects.GameObject>(object: T) {
    this.made.push(object);
    return object;
  }

  private shadow(x: number, y: number) {
    return this.keep(
      this.scene.add
        .graphics()
        .fillStyle(0x1e1038, 0.34)
        .fillRect(-6, -1, 13, 3)
        .fillRect(-4, -2, 9, 5)
        .setPosition(x, y)
        .setDepth(y - 1),
    );
  }

  private build() {
    this.dumpling();
    this.fade?.destroy();
    this.hangers = HANGERS.map((x, i) => ({
      x,
      shadow: this.shadow(x, HANGER_Y),
      // The festival-goers' colours, and their backs to the view: they are looking up.
      image: this.keep(
        this.scene.add.image(x, HANGER_Y, `fest-guest${i}`, '1-0').setOrigin(0.5, 1),
      ),
      lantern: this.keep(
        this.scene.add.image(x, HANGER_Y - 31, i % 2 ? 'fest-gold' : 'fest-red').setDepth(HANGER_Y),
      ),
    }));
    this.heap = [];
    for (const { x, y, wide, rows } of HEAPS) {
      const draw = random(x);
      for (let row = 0; row < rows; row++) {
        for (let i = 0; i < wide - row; i++) {
          const left = x - ((wide - row - 1) * 9) / 2;
          this.heap.push(
            this.keep(
              this.scene.add
                .image(Math.round(left + i * 9 + draw() * 2), y - row * 5, 'opening-dumpling')
                .setDepth(y + row * 0.01)
                .setVisible(false),
            ),
          );
        }
      }
    }
    this.thrown = this.keep(
      this.scene.add
        .image(0, 0, 'opening-dumpling')
        .setDepth(OVERHEAD + 1)
        .setVisible(false),
    );
    this.marks = this.keep(this.scene.add.graphics().setDepth(OVERHEAD + 1.2));
    this.fade = this.scene.add
      .rectangle(0, 0, 8000, 8000, 0x0b0a2c)
      .setScrollFactor(0)
      .setDepth(OVERHEAD + 4);
  }

  private dumpling() {
    if (this.scene.textures.exists('opening-dumpling')) return;
    const texture = this.scene.textures.createCanvas('opening-dumpling', 10, DUMPLING.length)!;
    const context = texture.getContext();
    const colours: Record<string, string> = {
      o: '#2a1c30',
      p: '#fbe6b8',
      q: '#e2b878',
      d: '#c89058',
    };
    DUMPLING.forEach((row, y) =>
      Array.from(row).forEach((mark, x) => {
        if (mark === '.') return;
        context.fillStyle = colours[mark];
        context.fillRect(x, y, 1, 1);
      }),
    );
    texture.refresh();
  }

  /** Take everything away. The dark stays, to be lifted off the town. */
  private finish(calm: boolean) {
    for (const object of this.made) object.destroy();
    this.made = [];
    this.hangers = [];
    this.heap = [];
    this.last = null;
    this.hooks.sellers(0);
    this.fade?.setAlpha(calm ? 0 : 1);
  }

  private lift(seconds: number) {
    if (!this.fade) return;
    this.fade.setAlpha(this.fade.alpha - seconds / 0.6);
    if (this.fade.alpha > 0) return;
    this.fade.destroy();
    this.fade = null;
  }

  /** The townsfolk reach up with their lanterns, hop as they go, and jump at the quake. */
  private hang(key: SceneKey, time: number, calm: boolean) {
    const here = key === 'ready' || key === 'shake';
    this.hangers.forEach(({ x, image, shadow, lantern }, i) => {
      const hop =
        calm || !here
          ? 0
          : key === 'ready'
            ? Math.max(0, Math.round(Math.sin(time * 7 + i * 2) * 3))
            : time > 0.5 && time < 0.9
              ? Math.round(Math.sin(((time - 0.5) / 0.4) * Math.PI) * 7)
              : 0;
      image
        .setPosition(x, HANGER_Y - hop)
        .setDepth(HANGER_Y)
        .setVisible(here);
      shadow.setVisible(here);
      // Dropped at the first jolt.
      const held = key === 'ready' || (key === 'shake' && time < 0.6);
      lantern.setPosition(x, HANGER_Y - 31 - hop).setVisible(held);
    });
  }

  /** A "!" over everyone as the ground moves. */
  private startle(key: SceneKey, time: number, hero: Point) {
    if (key !== 'shake' || time < 0.6) return;
    const heads = [...HANGERS.map((x) => ({ x, y: HANGER_Y })), hero];
    for (const { x, y } of heads) {
      const [px, py] = [Math.round(x), Math.round(y) - 40];
      this.marks
        .fillStyle(0x2a1c30)
        .fillRect(px - 5, py - 1, 11, 14)
        .fillRect(px - 2, py + 13, 5, 2)
        .fillStyle(0xffd964)
        .fillRect(px - 4, py, 9, 12)
        .fillStyle(0x2a1c30)
        .fillRect(px - 1, py + 2, 3, 5)
        .fillRect(px - 1, py + 8, 3, 3);
    }
  }

  /** Dust and fallen leaves thrown up as the Big Guest comes down. */
  private land(key: SceneKey, time: number, calm: boolean) {
    const age = time - LANDING;
    if (calm || key !== 'arrive' || age < 0 || age > 1.1) return;
    const draw = random(31);
    const { x, y } = TOWN.guest;
    const colours = [0xe8d8b8, 0xd8c0a0, 0xf09c38, 0x94b45c, 0xf4efd8];
    for (let i = 0; i < 70; i++) {
      const side = i % 2 ? 1 : -1;
      const speed = 30 + draw() * 90;
      const rise = 20 + draw() * 80;
      const size = 2 + Math.floor(draw() * 4);
      const px = x + side * (26 + draw() * 12 + speed * age * (1 - age * 0.35));
      const py = y - 4 + draw() * 8 - rise * age + 110 * age * age;
      this.marks
        .fillStyle(colours[i % colours.length], Math.max(0, 1 - age / 1.1))
        .fillRect(Math.round(px), Math.round(Math.min(py, y + 6)), size, size);
    }
  }

  /** Jagged lines beside their stomach as it growls. */
  private growls(key: SceneKey, time: number, calm: boolean) {
    if (key !== 'arrive') return;
    if (!((time >= 2 && time < 3) || (time >= 3.7 && time < 4.7))) return;
    const { x, y } = TOWN.guest;
    const beat = calm ? 0 : Math.floor(time * 9) % 2;
    for (const side of [-1, 1]) {
      for (let line = 0; line < 2; line++) {
        const from = x + side * (44 + line * 11 + beat * 2);
        const top = y - 40 - line * 3;
        const steps = Array.from({ length: 10 + line * 3 }, (_, i) => ({
          px: from + [0, 1, 2, 3, 2, 1][i % 6] * side,
          py: top + i * 2,
        }));
        // All the dark first, so that it edges the line without breaking it up.
        this.marks.fillStyle(0x2a1c30);
        for (const { px, py } of steps) this.marks.fillRect(px - 1, py - 1, 4, 4);
        this.marks.fillStyle(0xfff4c0);
        for (const { px, py } of steps) this.marks.fillRect(px, py, 2, 2);
      }
    }
  }

  /** Dumplings heap up by the stalls, the sellers fret, and only now and then does one get through. */
  private pile(key: SceneKey, time: number, calm: boolean) {
    const busy = key === 'stall';
    const count = !busy
      ? 0
      : calm
        ? this.heap.length
        : Math.floor(Math.min(1, Math.max(0, (time - 0.3) / 3.6)) * this.heap.length);
    this.heap.forEach((dumpling, i) => dumpling.setVisible(i < count));
    this.hooks.sellers(busy && !calm ? (Math.floor(time * 9) % 2 ? 2 : -2) : 0);

    const turn = (time % THROW) / 0.75;
    const flying = busy && !calm && turn < 1;
    this.thrown.setVisible(flying);
    if (flying) {
      const [x, y] = [HEAPS[0].x - 24, HEAPS[0].y - 26];
      this.thrown.setPosition(
        Math.round(x + (MOUTH.x - x) * turn),
        Math.round(y + (MOUTH.y - y) * turn - Math.sin(turn * Math.PI) * 44),
      );
    }
    if (!busy) return;
    // Drops of sweat by each seller's head.
    for (const [look, x, y] of TOWN.folk) {
      if (look !== 'auntie' && look !== 'uncle') continue;
      const fall = calm ? 3 : Math.floor((time * 22 + x) % 10);
      for (const side of [-12, 11]) {
        const [px, py] = [x + side, y - 26 + fall];
        this.marks
          .fillStyle(0x2a1c30)
          .fillRect(px - 1, py - 1, 4, 6)
          .fillStyle(0x90e8ff)
          .fillRect(px, py, 2, 4);
      }
    }
  }
}
