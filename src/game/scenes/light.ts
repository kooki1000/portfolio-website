/* Day turning to night over the town: the air, the glow round each light, the fireflies and the
   star that shows in the pond. */
import Phaser from 'phaser';
import { LIGHTS, type Look } from '../data/light.ts';
import { TOWN } from '../data/town.ts';
import { PAIR } from '../logic/secrets.ts';
import type { Point } from '../logic/collision.ts';
import { Air, glow, hiddenAt, pool } from './air.ts';

/** A depth above everything that stands in the town, including the trees past its bottom edge. */
export const OVERHEAD = TOWN.h * 2;
/** How long newly lit lanterns take to come up, in seconds. */
const KINDLE = 1.5;
const FIREFLIES = 70;

export interface Sky {
  /** 0 is afternoon, 0.5 evening and 1 night. */
  level: number;
  /** The mini-games whose hanging lanterns are lit, and the hidden lanterns touched. */
  lit: ReadonlySet<string>;
  visitor: Point;
  /** Whether to hold things still that only move for show. */
  calm: boolean;
}

interface Shine {
  image: Phaser.GameObjects.Image;
  /** An evening glow, or a halo at night. */
  night: boolean;
  look: Look;
  /** The mini-game that lights it, for a hanging lantern. */
  game?: string;
  /** Where in its wavering it starts. */
  phase: number;
}

/** The same scatter on every visit: a number from 0 to 1 for each whole number. */
const scatter = (i: number) => Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1;

export class Light {
  private readonly air: Air;
  private readonly sheet: Phaser.Textures.CanvasTexture;
  private readonly veil: Phaser.GameObjects.Image;
  private readonly shines: Shine[] = [];
  private readonly flies: [Phaser.GameObjects.Image, Phaser.GameObjects.Rectangle][] = [];
  private readonly star: Phaser.GameObjects.Graphics;
  /** When each game's lanterns were lit, in seconds. Those lit from the start have been so long. */
  private readonly since = new Map<string, number>();
  private drawn = '';
  private started = false;
  /** Whether the star in the water is flaring, as when it is clicked. */
  flare = false;

  constructor(private readonly scene: Phaser.Scene) {
    this.air = new Air(scene.textures.get('atlas').getSourceImage() as HTMLImageElement);
    const { width, height } = scene.scale;
    this.sheet = scene.textures.createCanvas('air', width, height)!;
    // Over the whole town, and fixed to the screen.
    this.veil = scene.add
      .image(0, 0, 'air')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(OVERHEAD)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);

    const sources: [string, number, number, string?][] = [
      ...TOWN.lights,
      ...TOWN.strings.map(([x, y, game]): [string, number, number, string] => [
        'string',
        x,
        y,
        game,
      ]),
    ];
    // A hidden lantern shines dimly once touched, lit by its own key, and fully once both have been.
    for (const [kind, x, y] of TOWN.lights) {
      if (kind !== 'hidden') continue;
      sources.push(['touched', x, y, hiddenAt(x, y)], ['found', x, y, PAIR]);
    }
    // All the glows first, then all the halos, so that each kind is drawn in one go.
    for (const night of [false, true]) {
      sources.forEach(([kind, x, y, game], i) => {
        const look = night ? LIGHTS[kind].halo : LIGHTS[kind].glow;
        if (!look) return;
        const { dx = 0, dy = 0, r, rgb } = look;
        const key = this.texture(night ? 'halo' : 'glow', r, rgb);
        const image = scene.add
          .image(x + dx - r, y + dy - r, key)
          .setOrigin(0)
          .setDepth(OVERHEAD + (night ? 0.2 : 0.1))
          .setVisible(false);
        if (night) image.setBlendMode(Phaser.BlendModes.SCREEN);
        this.shines.push({ image, night, look, game, phase: scatter(i + (night ? 40 : 0)) });
      });
    }

    const speck = this.texture('halo', 5, '190,255,120');
    for (let i = 0; i < FIREFLIES; i++) {
      const halo = scene.add
        .image(0, 0, speck)
        .setDepth(OVERHEAD + 0.3)
        .setBlendMode(Phaser.BlendModes.SCREEN);
      // Above all the halos, so that the two ways of blending do not take turns.
      const dot = scene.add
        .rectangle(0, 0, 1, 1, 0xeaffb0)
        .setOrigin(0)
        .setDepth(OVERHEAD + 0.35);
      this.flies.push([halo.setVisible(false), dot.setVisible(false)]);
    }
    this.star = scene.add.graphics().setDepth(OVERHEAD + 0.3);
    const spot = TOWN.spots.find((s) => s.key === 'star')!;
    this.star.setPosition(spot.hit[0] + 12, spot.hit[1] + 12);
  }

  /** `time` is in milliseconds. */
  update(time: number, sky: Sky) {
    this.kindle(time / 1000, sky.lit);
    this.veilOver(sky);
    this.shine(time / 1000, sky);
    this.fireflies(time / 1000, sky);
    this.twinkle(time, sky.calm);
  }

  /** A canvas of light made into a texture, once for each size and colour. */
  private texture(kind: 'glow' | 'halo', r: number, rgb: string) {
    const key = `${kind} ${r} ${rgb}`;
    if (!this.scene.textures.exists(key)) {
      this.scene.textures.addCanvas(key, kind === 'glow' ? glow(r, rgb) : pool(r, rgb));
    }
    return key;
  }

  /** Note newly lit lanterns, and draw the night again with them in it. */
  private kindle(seconds: number, lit: ReadonlySet<string>) {
    let changed = false;
    for (const game of lit) {
      if (this.since.has(game)) continue;
      this.since.set(game, this.started ? seconds : -KINDLE);
      changed = true;
    }
    // The opening's glimpse of the festival lights lanterns that then go dark again.
    for (const game of this.since.keys()) {
      if (lit.has(game)) continue;
      this.since.delete(game);
      changed = true;
    }
    this.started = true;
    if (!changed) return;
    this.air.light(lit);
    this.drawn = '';
  }

  /** Redraw the air, only when something in it has changed. */
  private veilOver({ level, visitor }: Sky) {
    const { width, height } = this.scene.scale;
    const { scrollX, scrollY } = this.scene.cameras.main;
    const x = Math.round(visitor.x);
    const y = Math.round(visitor.y);
    const near = level > 0.5 ? `${x},${y}` : '';
    const now = `${scrollX},${scrollY},${width},${height},${Math.round(level * 200)},${near}`;
    if (now === this.drawn) return;
    this.drawn = now;
    if (width !== this.sheet.width || height !== this.sheet.height) {
      this.sheet.setSize(width, height);
      this.veil.setSizeToFrame();
    }
    this.air.paint(this.sheet.context, scrollX, scrollY, level, { x, y });
    this.sheet.refresh();
  }

  private shine(seconds: number, { level, calm }: Sky) {
    const dusk = Math.min(1, level * 2);
    const dark = Math.max(0, level * 2 - 1);
    const evening = dusk * (1 - dark);
    for (const { image, night, look, game, phase } of this.shines) {
      let strength = night ? dark : evening;
      if (game) {
        const lit = this.since.get(game);
        if (lit === undefined) strength = 0;
        else {
          // A lit lantern shows as one even in daylight.
          if (!night) strength = Math.max(evening, 0.7 * (1 - dark));
          strength *= calm ? 1 : Math.min(1, (seconds - lit) / KINDLE);
        }
      }
      strength *= look.strength ?? 1;
      if (look.flicker) {
        strength *= calm ? 0.9 : 0.75 + 0.25 * Math.sin((seconds / 1.4 + phase) * Math.PI * 2);
      }
      image.setVisible(strength > 0.01).setAlpha(strength);
    }
  }

  /** Fireflies come out over the grass at night. */
  private fireflies(seconds: number, { level, calm }: Sky) {
    const dark = Math.max(0, level * 2 - 1);
    const t = calm ? 0 : seconds;
    this.flies.forEach(([halo, dot], i) => {
      const x = Math.round(30 + scatter(i + 3) * (TOWN.w - 60) + Math.sin(t * 0.5 + i) * 7);
      const y = Math.round(40 + scatter(i + 57) * (TOWN.h - 80) + Math.cos(t * 0.4 + i * 2) * 5);
      // Not over the paving.
      const paved = (x > 440 && x < 712 && y < 300) || (y > 300 && y < 356);
      const on = paved ? 0 : dark * (calm ? 1 : 0.55 + 0.45 * Math.sin(t * 2 + i * 1.7));
      halo
        .setPosition(x, y)
        .setAlpha(0.5 * on)
        .setVisible(on > 0.01);
      dot
        .setPosition(x, y)
        .setAlpha(on)
        .setVisible(on > 0.01);
    });
  }

  private twinkle(time: number, calm: boolean) {
    const arm = this.flare ? 6 : calm || Math.sin(time / 420) > 0.2 ? 3 : 1;
    if (this.star.getData('arm') === arm) return;
    this.star.setData('arm', arm);
    this.star
      .clear()
      .fillStyle(0xfff8d0)
      .fillRect(-arm, 0, arm * 2 + 1, 1)
      .fillRect(0, -arm, 1, arm * 2 + 1);
    if (this.flare) this.star.fillRect(-2, -2, 5, 5);
  }
}
