/* What is seen in town when a secret is set off: the cormorant's dive, the horse in the street, the
   whale under the pond, the rocket over it, the warm light across town, and the chimes, the star and
   the dumpling sellers stirring. Each is drawn for a few seconds and then cleared away. */
import Phaser from 'phaser';
import { TOWN } from '../data/town.ts';
import type { SetPiece } from '../logic/secrets.ts';
import { glow } from './air.ts';
import { OVERHEAD } from './light.ts';

/** The things that are in town already and only move. */
export interface Movers {
  /** Hang a chime this far to the side of where it belongs. */
  swing(chime: number, dx: number): void;
  /** Stand the dumpling sellers this far from their places. */
  shake(dx: number): void;
  /** Make the star in the pond flare. */
  flare(on: boolean): void;
}

interface Running {
  /** How long it lasts, in seconds. */
  life: number;
  age: number;
  draw(age: number, calm: boolean): void;
  end(): void;
}

/** How high up the bird and the fish are drawn: in front of the boat. */
const AFLOAT = 520;

export class SetPieces {
  private readonly running = new Map<string, Running>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly movers: Movers,
  ) {}

  /** Set it going. False if it is a spectacle that is still running. */
  start(piece: SetPiece) {
    const key = piece.kind === 'swing' ? `swing${piece.chime}` : piece.kind;
    const now = this.running.get(key);
    // What moves a thing already there starts afresh. A spectacle runs to its end first.
    if (now && !['twinkle', 'argue', 'swing'].includes(piece.kind)) return false;
    now?.end();
    this.running.set(key, { ...this.make(piece), age: 0 });
    return true;
  }

  update(seconds: number, calm: boolean) {
    for (const [key, piece] of this.running) {
      piece.age += seconds;
      if (piece.age < piece.life) piece.draw(piece.age, calm);
      else {
        piece.end();
        this.running.delete(key);
      }
    }
  }

  private make(piece: SetPiece): Omit<Running, 'age'> {
    switch (piece.kind) {
      case 'dive':
        return this.dive();
      case 'horse':
        return this.horse();
      case 'whale':
        return this.whale();
      case 'rocket':
        return this.rocket();
      case 'ray':
        return this.ray();
      case 'argue':
        return this.argue();
      case 'twinkle':
        return {
          life: 0.6,
          draw: () => this.movers.flare(true),
          end: () => this.movers.flare(false),
        };
      case 'swing': {
        const { chime } = piece;
        return {
          life: 1.2,
          draw: (t, calm) =>
            this.movers.swing(chime, calm ? 0 : Math.round(Math.sin(t * 18) * 3 * (1 - t / 1.2))),
          end: () => this.movers.swing(chime, 0),
        };
      }
    }
  }

  /** A picture from the atlas, hidden until it is put somewhere. */
  private sprite(name: string, depth: number) {
    const [, , , , anchorX, anchorY] = TOWN.sprites[name];
    const image = this.scene.add
      .image(0, 0, 'atlas', name)
      .setOrigin(0)
      .setDepth(depth)
      .setVisible(false);
    return {
      image,
      at(x: number, y: number) {
        image.setPosition(Math.round(x) - anchorX, Math.round(y) - anchorY).setVisible(true);
      },
    };
  }

  private graphics(depth: number) {
    return this.scene.add.graphics().setDepth(depth);
  }

  /** The bird leaps in, comes up with a golden fish, and the fish floats away as a lantern. */
  private dive() {
    const [boat] = TOWN.boat;
    const bird = this.sprite('bird', AFLOAT);
    const fish = this.sprite('goldfish', AFLOAT);
    const water = this.graphics(AFLOAT);
    const lantern = this.graphics(OVERHEAD + 1);
    if (!this.scene.textures.exists('wish light')) {
      this.scene.textures.addCanvas('wish light', glow(16, '255,200,90'));
    }
    const shine = this.scene.add
      .image(0, 0, 'wish light')
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setDepth(OVERHEAD + 1)
      .setVisible(false);
    const ripple = (x: number, y: number, k: number) => {
      if (k > 1) return;
      water
        .lineStyle(1, 0xe6dcff, 1 - k)
        .strokeRect(x - 4 - k * 9, y - 1 - k * 2, 8 + k * 18, 3 + k * 4);
    };
    return {
      life: 4.6,
      draw(t: number) {
        water.clear();
        fish.image.setVisible(false);
        if (t < 0.7) {
          bird.at(boat + 28 + t * 30, 490 - Math.sin((t / 0.7) * Math.PI) * 16 + t * 24);
          return;
        }
        if (t < 1.6) {
          bird.image.setVisible(false);
          ripple(boat + 50, 508, (t - 0.7) / 0.9);
          return;
        }
        bird.at(boat + 50, 511);
        const rise = Math.max(0, t - 2.6) * 30;
        if (t < 3.1) fish.at(boat + 63, 503 - rise);
        if (t < 2.6) {
          ripple(boat + 50, 510, t - 1.6);
          return;
        }
        if (t < 3.1) return;
        const alpha = Math.min(1, (4.6 - t) * 2);
        const y = 488 - rise;
        lantern
          .clear()
          .fillStyle(0x4a2430, alpha)
          .fillRect(boat + 60, y, 7, 14)
          .fillStyle(0xffd064, alpha)
          .fillRect(boat + 58, y + 2, 11, 10)
          .fillStyle(0xfff4c0, alpha)
          .fillRect(boat + 61, y + 4, 5, 6);
        shine
          .setPosition(boat + 63, y + 7)
          .setAlpha(alpha)
          .setVisible(true);
      },
      end() {
        for (const thing of [bird.image, fish.image, water, lantern, shine]) thing.destroy();
      },
    };
  }

  /** A horse trots the length of the main street, raising a little dust. */
  private horse() {
    const horses = [this.sprite('horse0', 345), this.sprite('horse1', 345)];
    const dust = this.graphics(345);
    return {
      life: 5,
      draw(t: number) {
        const step = Math.floor(t / 0.11) % 2;
        const x = 40 + t * 230;
        horses[1 - step].image.setVisible(false);
        horses[step].at(x, 345 - step);
        dust.clear().fillStyle(0xe8cca4, 0.7);
        for (let i = 1; i < 4; i++) {
          dust.fillRect(
            Math.round(x - 24 - i * 11),
            343 - ((i * 3 + Math.floor(t / 0.09)) % 6),
            3,
            2,
          );
        }
      },
      end() {
        for (const thing of [horses[0].image, horses[1].image, dust]) thing.destroy();
      },
    };
  }

  /**
   * A great shadow glides the length of the pond, below the surface. With motion reduced it lies still
   * in the middle, and only comes and goes.
   */
  private whale() {
    const [cx, cy, rx, ry] = TOWN.pond;
    const { textures } = this.scene;
    const sheet = textures.exists('whale')
      ? (textures.get('whale') as Phaser.Textures.CanvasTexture)
      : textures.createCanvas('whale', rx * 2, ry * 2)!;
    const context = sheet.context;
    const image = this.scene.add
      .image(cx - rx, cy - ry, 'whale')
      .setOrigin(0)
      .setDepth(-0.5);
    const oval = (x: number, y: number, across: number, down: number, turn = 0) => {
      context.beginPath();
      context.ellipse(x, y, across, down, turn, 0, Math.PI * 2);
      context.fill();
    };
    return {
      life: 7,
      draw(t: number, calm: boolean) {
        // Head to tail it reaches further back than forward, so it rests a little right of middle.
        const x = calm ? rx + 10 : -60 + (t / 7) * (rx * 2 + 120);
        const y = calm ? ry : ry + Math.sin(t) * 5;
        const tail = calm ? 0 : Math.sin(t * 4) * 4;
        context.clearRect(0, 0, rx * 2, ry * 2);
        context.save();
        context.beginPath();
        context.ellipse(rx, ry, rx - 2, ry - 2, 0, 0, Math.PI * 2);
        context.clip();
        context.fillStyle = `rgba(14,12,48,${0.62 * Math.min(1, t, 7 - t)})`;
        oval(x, y, 46, 17);
        oval(x + 6, y + 14, 14, 5, 0.5);
        context.beginPath();
        context.moveTo(x - 40, y);
        context.lineTo(x - 66, y - 14 + tail);
        context.lineTo(x - 58, y);
        context.lineTo(x - 66, y + 14 + tail);
        context.fill();
        context.restore();
        sheet.refresh();
      },
      end: () => image.destroy(),
    };
  }

  /** A very small rocket crosses the pond. */
  private rocket() {
    const [cx, cy, rx] = TOWN.pond;
    const rocket = this.sprite('rocket', OVERHEAD + 1);
    const trail = this.graphics(OVERHEAD + 1);
    return {
      life: 2.8,
      draw(t: number) {
        const x = cx - rx + (t / 2.8) * rx * 2;
        const y = cy - 14 - Math.sin((t / 2.8) * Math.PI) * 26;
        trail.clear();
        for (let i = 1; i < 12; i++) {
          trail
            .fillStyle(i % 2 ? 0xffd064 : 0xff8c48)
            .fillRect(Math.round(x - 8 - i * 6), Math.round(y + (i % 3) - 1 + i * 0.6), 3, 2);
        }
        rocket.at(x, y);
      },
      end() {
        rocket.image.destroy();
        trail.destroy();
      },
    };
  }

  /** A warm ray of light sweeps across the town. With motion reduced it only comes and goes. */
  private ray() {
    const { textures, scale } = this.scene;
    const sheet = textures.exists('ray')
      ? (textures.get('ray') as Phaser.Textures.CanvasTexture)
      : textures.createCanvas('ray', scale.width, scale.height)!;
    const image = this.scene.add
      .image(0, 0, 'ray')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(OVERHEAD + 2)
      .setBlendMode(Phaser.BlendModes.SCREEN);
    return {
      life: 4,
      draw(t: number, calm: boolean) {
        const { width, height } = scale;
        if (width !== sheet.width || height !== sheet.height) {
          sheet.setSize(width, height);
          image.setSizeToFrame();
        }
        const { context } = sheet;
        const swell = Math.sin((t / 4) * Math.PI);
        const x = -width * 0.8 + (calm ? 0.5 : t / 4) * width * 2.2;
        const band = context.createLinearGradient(x, 0, x + width * 0.6, width * 0.22);
        band.addColorStop(0, 'rgba(255,200,90,0)');
        band.addColorStop(0.5, `rgba(255,214,120,${calm ? 0.5 * swell : 0.75})`);
        band.addColorStop(1, 'rgba(255,200,90,0)');
        context.clearRect(0, 0, width, height);
        context.fillStyle = band;
        context.fillRect(0, 0, width, height);
        context.fillStyle = `rgba(255,190,100,${0.22 * swell})`;
        context.fillRect(0, 0, width, height);
        sheet.refresh();
      },
      end: () => image.destroy(),
    };
  }

  /** The two dumpling sellers have it out, shaking, with a mark over each head. */
  private argue() {
    const marks = this.graphics(OVERHEAD + 1);
    const heads = TOWN.folk.filter(([, , , , key]) => key === 'steamed' || key === 'fried');
    const { movers } = this;
    return {
      life: 3.5,
      draw(t: number, calm: boolean) {
        movers.shake(calm ? 0 : (Math.floor(t / 0.07) % 2) * 2 - 1);
        marks.clear();
        // The marks blink, unless motion is reduced.
        if (!calm && Math.floor(t * 4) % 2) return;
        marks.fillStyle(0xff6c58);
        for (const [, x, y] of heads) {
          marks.fillRect(x - 1, y - 40, 3, 7).fillRect(x - 1, y - 31, 3, 3);
        }
      },
      end() {
        movers.shake(0);
        marks.destroy();
      },
    };
  }
}
