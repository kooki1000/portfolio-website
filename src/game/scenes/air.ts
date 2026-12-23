/* The colour of the air, which the town is multiplied by: clear by day, then a sunset, then a blue
   night with pools of lantern light. Drawn on canvases, so it serves both the screen and the maps. */
import { AIR, LIGHTS, VISITOR } from '../data/light.ts';
import { TOWN } from '../data/town.ts';
import { shineOf } from '../logic/secrets.ts';
import type { Point } from '../logic/collision.ts';
import { spotAt } from '../logic/spots.ts';

/** The order of dots in a 4 x 4 dither. */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const discs = new Map<string, HTMLCanvasElement>();

function canvas(width: number, height: number) {
  const made = document.createElement('canvas');
  made.width = width;
  made.height = height;
  return made;
}

/** A round light, `alpha(d, x, y)` giving its strength at distance d (0 the middle, 1 the rim). */
function disc(
  key: string,
  r: number,
  rgb: string,
  alpha: (d: number, x: number, y: number) => number,
) {
  const id = `${key} ${r} ${rgb}`;
  let made = discs.get(id);
  if (made) return made;
  made = canvas(r * 2 + 1, r * 2 + 1);
  const context = made.getContext('2d')!;
  const picture = context.createImageData(made.width, made.height);
  const [red, green, blue] = rgb.split(',').map(Number);
  for (let y = 0; y < made.height; y++) {
    for (let x = 0; x < made.width; x++) {
      const d = Math.hypot(x - r, y - r) / r;
      const at = (y * made.width + x) * 4;
      picture.data.set([red, green, blue, Math.round(alpha(d, x, y) * 255)], at);
    }
  }
  context.putImageData(picture, 0, 0);
  discs.set(id, made);
  return made;
}

/** A pool of light on the ground: steps of brightness, dithered only along their edges. */
export const pool = (r: number, rgb: string) =>
  disc('pool', r, rgb, (d, x, y) => {
    const edge = ((BAYER[y % 4][x % 4] + 0.5) / 16 - 0.5) * 0.3;
    return Math.min(1, Math.floor(Math.max(0, 1 - d) * 8 + edge + 0.6) / 6);
  });

/** A soft glow of three rings. */
export const glow = (r: number, rgb: string) =>
  disc('glow', r, rgb, (d) => (d > 1 ? 0 : d > 0.66 ? 0.09 : d > 0.36 ? 0.2 : 0.36));

/** Which of the hidden lanterns stands at (x, y). */
export const hiddenAt = (x: number, y: number) => spotAt(TOWN.spots, x, y)!.key;

export class Air {
  /** The whole town's night, with its pools of light. */
  private readonly night = canvas(TOWN.w, TOWN.h);
  /** Glass, doorways and lit lanterns, in white: these keep their own colours in the dark. */
  private readonly bright = canvas(TOWN.w, TOWN.h);

  constructor(private readonly atlas: CanvasImageSource) {
    this.light(new Set());
  }

  /** Draw the night again, with the hanging lanterns of these games, and any hidden ones, lit. */
  light(lit: ReadonlySet<string>) {
    const strings = TOWN.strings.filter(([, , game]) => lit.has(game));
    const night = this.night.getContext('2d')!;
    night.globalCompositeOperation = 'source-over';
    night.globalAlpha = 1;
    night.fillStyle = AIR.night;
    night.fillRect(0, 0, TOWN.w, TOWN.h);
    night.globalCompositeOperation = 'lighter';
    const add = (kind: string, x: number, y: number) => {
      const { dx = 0, dy = 0, r, rgb, strength = 1 } = LIGHTS[kind].pool;
      night.globalAlpha = strength;
      night.drawImage(pool(r, rgb), x + dx - r, y + dy - r);
    };
    for (const [kind, x, y] of TOWN.lights) {
      add(kind === 'hidden' ? shineOf(hiddenAt(x, y), lit) : kind, x, y);
    }
    for (const [x, y] of strings) add('string', x, y);

    const bright = this.bright.getContext('2d')!;
    bright.clearRect(0, 0, TOWN.w, TOWN.h);
    bright.fillStyle = '#fff';
    for (const [x, y, w, h] of TOWN.windows) bright.fillRect(x, y, w, h);
    for (const [x, y] of strings) {
      bright.fillRect(x - 2, y - 3, 5, 8);
      bright.fillRect(x - 3, y - 2, 7, 6);
    }
    for (const [name, x, y] of TOWN.glowing) {
      const [sx, sy, w, h, anchorX, anchorY] = TOWN.sprites[name];
      const shape = canvas(w, h);
      const context = shape.getContext('2d')!;
      context.drawImage(this.atlas, sx, sy, w, h, 0, 0, w, h);
      context.globalCompositeOperation = 'source-in';
      context.fillStyle = '#fff';
      context.fillRect(0, 0, w, h);
      bright.drawImage(shape, x - anchorX, y - anchorY);
    }
  }

  /**
   * Fill `context` with the air over the part of the town whose top left is (left, top). `level` runs
   * from 0 (afternoon) through 0.5 (evening) to 1 (night).
   */
  paint(
    context: CanvasRenderingContext2D,
    left: number,
    top: number,
    level: number,
    visitor?: Point,
  ) {
    const { width, height } = context.canvas;
    const dusk = Math.min(1, level * 2); // how far the sun has set
    const dark = Math.max(0, level * 2 - 1); // how far night has fallen
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.fillStyle = AIR.day;
    context.fillRect(0, 0, width, height);
    if (dusk > 0) {
      const sunset = context.createLinearGradient(-left, 0, TOWN.w - left, 0);
      sunset.addColorStop(0, AIR.west);
      sunset.addColorStop(1, AIR.east);
      context.globalAlpha = dusk;
      context.fillStyle = sunset;
      context.fillRect(0, 0, width, height);
    }
    if (dark > 0) {
      context.globalAlpha = dark;
      context.drawImage(this.night, -left, -top);
      if (visitor) {
        const { dy = 0, r, rgb, strength = 1 } = VISITOR;
        context.globalCompositeOperation = 'lighter';
        context.globalAlpha = dark * strength;
        context.drawImage(pool(r, rgb), visitor.x - left - r, visitor.y + dy - top - r);
        context.globalCompositeOperation = 'source-over';
      }
      context.globalAlpha = dark;
      context.drawImage(this.bright, -left, -top);
    }
    context.globalAlpha = 1;
  }
}
