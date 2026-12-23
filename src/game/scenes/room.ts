/* The inside of a building: the room's pictures, the people standing in it and the light on them. */
import Phaser from 'phaser';
import farmhouseUrl from '../../assets/game/room-farmhouse.png?url';
import innUrl from '../../assets/game/room-inn.png?url';
import shopUrl from '../../assets/game/room-shop.png?url';
import teahouseUrl from '../../assets/game/room-teahouse.png?url';
import templeUrl from '../../assets/game/room-temple.png?url';
import workshopUrl from '../../assets/game/room-workshop.png?url';
import { AIR, ROOMS, type Frame, type Layer, type Room, type RoomKey } from '../data/rooms.ts';
import { lightAt, shows } from '../logic/rooms.ts';
import { BUILT } from '../logic/script.ts';
import { scrollAlong } from '../logic/view.ts';
import type { Keys, Walker } from '../logic/walker.ts';
import { glow } from './air.ts';
import { COMPANIONS, Person } from './town.ts';

const SHEETS: Record<RoomKey, string> = {
  temple: templeUrl,
  inn: innUrl,
  shop: shopUrl,
  teahouse: teahouseUrl,
  farmhouse: farmhouseUrl,
  workshop: workshopUrl,
};

/** Just above the shafts of light. */
const HALOS = 2001;
/** How long a room takes to change between day and night, and the Great Lantern to rise, in ms. */
const TURN = 1000;
const RISE = 1600;
/** How fast the view moves up to clear the message box, in art pixels a millisecond. */
const LIFT = 0.4;

export interface RoomHooks {
  keys(): Keys;
  /** Whether to hold things still that only move for show. */
  calm(): boolean;
  /** Whether it is night, which decides who is here. */
  dark(): boolean;
  stamps(): ReadonlySet<string>;
  /** The room's picture is up. */
  ready(): void;
  /** What is being read of, from its top to its foot in the room, if something is. */
  reading(): { top: number; bottom: number } | null;
  /** How much of the view, from the top and in art pixels, the message box leaves clear. */
  clear(): number;
  fail(): void;
  /** A frame has moved on by this long. (x, y) is the top left of the view. */
  frame(x: number, y: number, milliseconds: number): void;
}

type Picture = Phaser.GameObjects.Image | undefined;

export class RoomScene extends Phaser.Scene {
  private key!: RoomKey;
  private room!: Room;
  private built = false;
  private hero!: Person;
  private companions: [Person, number][] = [];
  private pictures: { layer: Layer; day: Picture; night: Picture }[] = [];
  private halos: Phaser.GameObjects.Image[] = [];
  /** How far into night the room is: 0 day, 1 night. */
  private night = 0;
  /** How far the Great Lantern floats up, in the one room that has it. */
  private rise = 0;
  /** How long the visitor has been here, in ms. */
  private since = 0;
  /** How far the view has moved up for the message box, in art pixels. */
  private lift = 0;

  constructor(
    private readonly walker: Walker,
    private readonly hooks: RoomHooks,
  ) {
    super('room');
  }

  init({ room }: { room: RoomKey }) {
    this.key = room;
    this.room = ROOMS[room];
    this.built = false;
  }

  preload() {
    // A room's pictures are fetched the first time it is entered.
    if (!this.textures.exists(this.sheet)) this.load.image(this.sheet, SHEETS[this.key]);
  }

  create() {
    if (!this.textures.exists(this.sheet)) {
      this.hooks.fail();
      return;
    }
    const calm = this.hooks.calm();
    this.night = this.hooks.dark() ? 1 : 0;
    this.since = 0;
    this.lift = 0;
    this.rise = this.room.layers.find(({ rise }) => rise)?.rise ?? 0;
    this.cameras.main.setBackgroundColor('#0c0828');
    this.pictures = this.room.layers.map((layer) => ({
      layer,
      day: this.picture(layer, 'day'),
      night: this.picture(layer, 'night'),
    }));
    this.halos = this.room.glows.map(([x, y, r, rgb]) => {
      const key = `room glow ${r} ${rgb}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, glow(r, rgb));
      return this.add
        .image(x - r, y - r, key)
        .setOrigin(0)
        .setDepth(HALOS)
        .setBlendMode(Phaser.BlendModes.SCREEN);
    });
    this.hero = new Person(this, 'hero');
    this.companions = COMPANIONS.map(([look, behind]) => [new Person(this, look), behind]);
    this.built = true;
    this.hooks.ready();
    if (!calm) this.cameras.main.fadeIn(220, 12, 8, 40);
    this.draw(0, 0);
  }

  update(time: number, delta: number) {
    if (!this.built) return;
    // A long gap, such as after switching tabs, must not carry the visitor through a wall.
    const milliseconds = Math.min(delta, 50);
    this.walker.update(milliseconds / 1000, this.hooks.keys());
    this.since += milliseconds;
    this.draw(time, milliseconds);
  }

  private get sheet() {
    return `room-${this.key}`;
  }

  /** A layer's picture by day or by night, if it has one. Night lies just over day. */
  private picture(layer: Layer, when: 'day' | 'night'): Picture {
    const frame: Frame | undefined = layer[when];
    if (!frame) return undefined;
    const [sx, sy, width, height, x, y] = frame;
    const texture = this.textures.get(this.sheet);
    const name = `${layer.name}:${when}`;
    if (!texture.has(name)) texture.add(name, 0, sx, sy, width, height);
    const image = this.add
      .image(x, y, this.sheet, name)
      .setOrigin(0)
      .setDepth(layer.depth + (when === 'night' ? 0.01 : 0));
    if (layer.screen) image.setBlendMode(Phaser.BlendModes.SCREEN);
    return image;
  }

  /** Move the characters and the view to where the walker now is, and light the room. */
  private draw(time: number, milliseconds: number) {
    const { walker, room } = this;
    const step = walker.moving ? Math.floor(walker.distance / 9) % 2 : 0;
    this.hero.place(walker.x, walker.y + 0.2, walker.facing, step);
    this.companions.forEach(([person, behind], i) => {
      const at = walker.follower(behind);
      person.place(at.x, at.y, at.facing, walker.moving ? (step + i + 1) % 2 : 0);
    });
    const { width, height } = this.scale;
    const x = scrollAlong(walker.x, width, room.w);
    const rest = scrollAlong(walker.y - 14, height, room.h);
    const y = Math.round(rest + this.liftFrom(rest, milliseconds));
    this.cameras.main.setScroll(x, y);
    this.hooks.frame(x, y, milliseconds);
    // The frame may have walked the visitor out of the door.
    if (this.scene.isActive()) this.light(time, milliseconds);
  }

  /**
   * How far above its usual place the view is, so that what is being read of, low in the room, is
   * not behind the message box. The thing's top stays on screen.
   */
  private liftFrom(rest: number, milliseconds: number) {
    const thing = this.hooks.reading();
    const wanted = thing
      ? Math.max(0, Math.min(thing.bottom + 4 - this.hooks.clear(), thing.top - 4) - rest)
      : 0;
    const step = this.hooks.calm() ? Infinity : milliseconds * LIFT;
    this.lift += Math.max(-step, Math.min(step, wanted - this.lift));
    return this.lift;
  }

  /** After the frame has moved the day on. */
  private light(time: number, milliseconds: number) {
    const { walker, room } = this;
    const calm = this.hooks.calm();
    const stamps = this.hooks.stamps();
    const target = this.hooks.dark() ? 1 : 0;
    const turned = calm ? 1 : milliseconds / TURN;
    this.night += Math.max(-turned, Math.min(turned, target - this.night));
    const night = this.night;

    // How far short of its height the risen lantern still is, from 1 to 0.
    const below = calm ? 0 : (1 - Math.min(1, this.since / RISE)) ** 2;

    for (const { layer, day, night: dark } of this.pictures) {
      const there = shows(layer, stamps);
      // Something with a picture for each keeps the day's underneath as the night's comes in.
      const fading = !layer.screen && !!dark;
      day?.setVisible(there && !(fading && night === 1)).setAlpha(fading ? 1 : 1 - night);
      dark?.setVisible(there && night > 0).setAlpha(night);
      if (layer.rise) {
        const lift = Math.round(layer.rise * below);
        day?.setY(layer.day![5] + lift);
        dark?.setY(layer.night![5] + lift);
      }
    }

    this.halos.forEach((halo, i) => {
      const [, y, r, rgb, byDay, byNight, wanted] = room.glows[i];
      // Flames waver. Cool light from a window holds still.
      const [red, , blue] = rgb.split(',').map(Number);
      const wavers = red > blue;
      const flicker = !wavers || calm ? 1 : 0.85 + 0.15 * Math.sin(time / 220 + i * 2.1);
      const strength = (byDay + (byNight - byDay) * night) * flicker;
      // The Great Lantern's own halo floats up with it.
      const lift = wanted === BUILT.length ? Math.round(this.rise * below) : 0;
      halo
        .setVisible(shows({ stamps: wanted }, stamps) && strength > 0.01)
        .setAlpha(strength)
        .setY(y - r + lift);
    });

    const lamps = room.lamps.filter((lamp) => shows({ stamps: lamp[7] }, stamps));
    const tint = (at: { x: number; y: number }) => lightAt(lamps, AIR, at.x, at.y, night);
    this.hero.light(tint(walker));
    for (const [person, behind] of this.companions) person.light(tint(walker.follower(behind)));
  }
}
