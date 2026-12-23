import Phaser from 'phaser';
import atlasUrl from '../../assets/game/atlas.png?url';
import charsUrl from '../../assets/game/chars.png?url';
import groundUrl from '../../assets/game/ground.png?url';
import guestUrl from '../../assets/game/guest.png?url';
import type { SoundName } from '../data/sound.ts';
import { TOWN } from '../data/town.ts';
import { faceOf, type Mood } from '../logic/guest.ts';
import { quakeAt } from '../logic/opening.ts';
import type { SetPiece } from '../logic/secrets.ts';
import { scrollAlong } from '../logic/view.ts';
import type { Keys, Walker } from '../logic/walker.ts';
import type { Point } from '../logic/collision.ts';
import { Air } from './air.ts';
import { Festivities } from './festival.ts';
import { BigGuest } from './guest.ts';
import { Light, OVERHEAD } from './light.ts';
import { OpeningShow, type Beat } from './opening.ts';
import { SetPieces } from './set-pieces.ts';
import { SkyLantern } from './sky.ts';

/** A character frame in chars.png. Each look has two walk frames across and four facings down. */
const FRAME = { width: 16, height: 25 };
/** How far each companion walks behind the visitor. */
export const COMPANIONS = [
  ['mage', 18],
  ['knight', 36],
] as const;

/** Everything that stands on the ground: [frame, x, y, depth]. */
const STANDING: [string, number, number, number][] = [
  ...TOWN.props,
  ...TOWN.chimes.map(([x, y, depth], i): [string, number, number, number] => [
    `chime${i}`,
    x,
    y,
    depth,
  ]),
  ['boat', TOWN.boat[0], TOWN.boat[1], TOWN.boat[1] + 1],
];

/** The mini-games, whose keepers stand under a little lantern. */
const GAMES = TOWN.places.map(([game]) => game);
/** Every game's lanterns, as the opening's glimpse of the festival shows them. */
const ALL_LIT: ReadonlySet<string> = new Set(GAMES);

export interface TownHooks {
  keys(): Keys;
  /** Whether to hold things still that only move for show. */
  calm(): boolean;
  stamped(game: string): boolean;
  /** The hidden lanterns found so far. */
  lanterns(): Iterable<string>;
  /** How dark it is: 0 afternoon, 0.5 evening, 1 night. */
  level(): number;
  /** The scene of the opening that is on, if it is running. */
  opening(): Beat | null;
  /** How the Big Guest feels. */
  mood(): Mood;
  sound(name: SoundName): void;
  /** The festival: seconds into its show while it runs, and whether the town is dressed for it. */
  festival(): { show: number | null; on: boolean };
  /** Where the view is centred, given where the visitor is. */
  view(visitor: Point): Point;
  /** A firework of the festival's show has gone off. */
  bang(): void;
  /** Whether the town can be seen, with nothing opened over it. */
  seen(): boolean;
  /** Whether the visitor has gone into a building, whose picture may still be on its way. */
  indoors(): boolean;
  /** The town is drawn. `map` draws the whole of it as it looks at a level of dark. */
  ready(map: (level: number) => HTMLCanvasElement): void;
  fail(): void;
  /** A frame has moved on by this long. (x, y) is the top left of the view. */
  frame(x: number, y: number, milliseconds: number): void;
}

/** A character, drawn over a small shadow. */
export class Person {
  private readonly shadow: Phaser.GameObjects.Graphics;
  private readonly image: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    private readonly look: string,
  ) {
    this.shadow = scene.add
      .graphics()
      .fillStyle(0x1e1038, 0.34)
      .fillRect(-6, -1, 13, 3)
      .fillRect(-4, -2, 9, 5);
    this.image = scene.add.image(0, 0, 'chars', `${look}-0-0`).setOrigin(0);
  }

  /** The colour of the light they stand in, as indoors. */
  light(colour: number) {
    this.image.setTint(colour);
  }

  /** Stand with the feet at (x, y). */
  place(x: number, y: number, facing: number, step = 0) {
    const [px, py] = [Math.round(x), Math.round(y)];
    this.shadow.setPosition(px, py).setDepth(y);
    this.image
      .setPosition(px - 8, py - 24)
      .setFrame(`${this.look}-${facing}-${step}`)
      .setDepth(y);
  }
}

/** The town, seen from above. */
export class TownScene extends Phaser.Scene {
  private failed = false;
  private hero!: Person;
  private companions: [Person, number][] = [];
  private markers: [string, number, Phaser.GameObjects.Graphics][] = [];
  private seals = new Map<string, Phaser.GameObjects.Graphics>();
  private light!: Light;
  private lantern!: SkyLantern;
  private pieces!: SetPieces;
  private festivities!: Festivities;
  private guest!: BigGuest;
  private opening!: OpeningShow;
  private chimes: Phaser.GameObjects.Image[] = [];
  private sellers: [Person, number, number, number][] = [];
  /**
   * The games whose lanterns are up, and the hidden lanterns found. A stamp won out of sight waits
   * until the town is back.
   */
  private readonly lit = new Set<string>();

  constructor(
    private readonly walker: Walker,
    private readonly hooks: TownHooks,
  ) {
    super('town');
  }

  preload() {
    this.load.on('loaderror', () => (this.failed = true));
    this.load.image('ground', groundUrl);
    this.load.image('atlas', atlasUrl);
    this.load.image('chars', charsUrl);
    this.load.image('guest', guestUrl);
  }

  create() {
    if (this.failed) {
      this.hooks.fail();
      return;
    }
    this.addFrames();
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-1);
    for (const [name, x, y, depth] of STANDING) {
      const [, , , , anchorX, anchorY] = TOWN.sprites[name];
      const image = this.add
        .image(x - anchorX, y - anchorY, 'atlas', name)
        .setOrigin(0)
        .setDepth(depth);
      // In the order of TOWN.chimes, which is the order of the four tones.
      if (/^chime\d$/.test(name)) this.chimes.push(image);
    }
    for (const [look, x, y, facing, key] of TOWN.folk) {
      const person = new Person(this, look);
      person.place(x, y, facing);
      if (key === 'steamed' || key === 'fried') this.sellers.push([person, x, y, facing]);
      if (!GAMES.includes(key)) continue;
      this.markers.push([key, y - 37, this.marker(x)]);
      this.seals.set(key, this.seal(x, y - 32));
    }
    this.hero = new Person(this, 'hero');
    this.companions = COMPANIONS.map(([look, behind]) => [new Person(this, look), behind]);
    this.gather();
    this.light = new Light(this);
    this.lantern = new SkyLantern(this, this.lit.has('merge'));
    const [[, chimeY]] = TOWN.chimes;
    this.pieces = new SetPieces(this, {
      swing: (chime, dx) => {
        const [x] = TOWN.chimes[chime];
        const [, , , , anchorX, anchorY] = TOWN.sprites[`chime${chime}`];
        this.chimes[chime].setPosition(x - anchorX + dx, chimeY - anchorY);
      },
      shake: (dx) => {
        for (const [person, x, y, facing] of this.sellers) person.place(x + dx, y, facing);
      },
      flare: (on) => (this.light.flare = on),
    });
    this.festivities = new Festivities(this, () => this.hooks.bang());
    this.guest = new BigGuest(this);
    this.opening = new OpeningShow(this, {
      sound: (name) => this.hooks.sound(name),
      sellers: (dx) => {
        for (const [person, x, y, facing] of this.sellers) person.place(x + dx, y, facing);
      },
    });
    this.draw(0, 0);
    this.hooks.ready(this.maps());
  }

  update(time: number, delta: number) {
    // Indoors the town holds its last picture, until the room's is there to cover it.
    if (this.failed || this.hooks.indoors()) return;
    // A long gap, such as after switching tabs, must not carry the visitor through a wall.
    const milliseconds = Math.min(delta, 50);
    this.walker.update(milliseconds / 1000, this.hooks.keys());
    this.draw(time, milliseconds);
  }

  /** Show what a secret sets off, and say whether it began. Only once the town is drawn. */
  setOff(piece: SetPiece) {
    return this.pieces.start(piece);
  }

  /** Take in the stamps won and the lanterns found so far. */
  private gather() {
    for (const game of GAMES) if (this.hooks.stamped(game)) this.lit.add(game);
    for (const key of this.hooks.lanterns()) this.lit.add(key);
  }

  /** A little lit lantern that bobs over a game keeper's head. */
  private marker(x: number) {
    return this.add
      .graphics()
      .fillStyle(0x2a1c30)
      .fillRect(-4, -2, 9, 13)
      .fillStyle(0xffd064)
      .fillRect(-3, 0, 7, 9)
      .fillStyle(0xfff4c0)
      .fillRect(-1, 2, 3, 5)
      .fillStyle(0xc84838)
      .fillRect(-2, -1, 5, 1)
      .fillRect(-2, 9, 5, 1)
      .setX(x)
      .setDepth(OVERHEAD + 1);
  }

  /** The red seal that takes the lantern's place once the stamp is won. */
  private seal(x: number, y: number) {
    return this.add
      .graphics()
      .fillStyle(0xc4303c)
      .fillCircle(0, 0, 6)
      .fillStyle(0xfff0e0)
      .fillRect(-2, -3, 5, 7)
      .fillRect(-1, -4, 3, 9)
      .fillStyle(0xc4303c)
      .fillRect(-2, 0, 5, 1)
      .setPosition(x, y)
      .setDepth(OVERHEAD + 1)
      .setVisible(false);
  }

  /** Move the characters and the view to where the walker now is. */
  private draw(time: number, milliseconds: number) {
    const { walker } = this;
    const step = walker.moving ? Math.floor(walker.distance / 9) % 2 : 0;
    const beat = this.hooks.opening();
    const calm = this.hooks.calm();
    // A shade in front of a companion standing on the same spot. In the opening they look up at the
    // lanterns, and then at who has arrived.
    const facing = beat ? (beat.key === 'ready' || beat.key === 'shake' ? 1 : 3) : walker.facing;
    this.hero.place(walker.x, walker.y + 0.2, facing, step);
    this.companions.forEach(([person, behind], i) => {
      const at = walker.follower(behind);
      person.place(at.x, at.y, at.facing, walker.moving ? (step + i + 1) % 2 : 0);
    });

    // The view follows the visitor, or the festival, and stops at the town's edges.
    const { width, height } = this.scale;
    const look = this.hooks.view({ x: walker.x, y: walker.y - 14 });
    const x = scrollAlong(look.x, width, TOWN.w);
    const y = scrollAlong(look.y, height, TOWN.h);
    const quake = beat ? quakeAt(beat.key, beat.time, calm) : { x: 0, y: 0 };
    this.cameras.main.setScroll(x + quake.x, y + quake.y);
    const bob = calm ? 0 : Math.round(Math.sin(time / 260) * 1.5);
    const showing = this.hooks.festival().show !== null;
    for (const [game, top, marker] of this.markers) {
      const won = this.hooks.stamped(game);
      marker.setY(top + bob).setVisible(!won && !beat);
      this.seals.get(game)!.setVisible(won && !showing);
    }
    this.hooks.frame(x, y, milliseconds);
    // The frame may have walked the visitor in at a door.
    if (this.hooks.indoors()) return;
    // After the frame has moved the day on.
    if (this.hooks.seen()) this.gather();
    const level = this.hooks.level();
    // The frame may have begun or ended the opening.
    const scene = this.hooks.opening();
    const glimpse = scene?.key === 'feed';
    this.pieces.update(milliseconds / 1000, calm);
    this.light.update(time, {
      level,
      lit: glimpse ? ALL_LIT : this.lit,
      visitor: walker,
      calm,
    });
    this.festivities.update(milliseconds / 1000, {
      ...this.hooks.festival(),
      level,
      calm,
      view: { x, y, width, height },
      // The garlands go up in the first scene, and swing when the ground shakes.
      hung: scene?.key === 'ready' && !calm ? Math.min(1, Math.max(0, scene.time - 0.5) / 4.3) : 1,
      swing: scene?.key === 'shake' && !calm && scene.time > 0.4 ? 3 : 0,
    });
    this.lantern.update(milliseconds, this.lit.has('merge'), level, calm);
    this.opening.update(scene, walker, calm, milliseconds / 1000);
    const mood = this.hooks.mood();
    const idle = {
      face: faceOf(mood, calm ? 0 : time / 1000),
      hungry: mood !== 'full',
    };
    this.guest.draw(scene ? this.opening.pose(scene.key, scene.time, calm) : idle, bob);
    // Before they drop in, their shadow grows where they will land.
    if (scene?.key === 'shake') this.guest.loom(calm ? 0 : (scene.time - 2) / 1.8);
  }

  /** The whole town as it looks by day or night, for the maps. Each is drawn once. */
  private maps() {
    const day = this.picture();
    const made = new Map<string, HTMLCanvasElement>();
    let air: Air | null = null;
    const blank = () => {
      const canvas = document.createElement('canvas');
      canvas.width = TOWN.w;
      canvas.height = TOWN.h;
      return canvas;
    };
    return (level: number) => {
      // Afternoon, evening and night are enough for a map.
      const near = Math.round(level * 2) / 2;
      if (near === 0) return day;
      const key = `${near} ${[...this.lit].join()}`;
      let map = made.get(key);
      if (map) return map;
      air ??= new Air(this.textures.get('atlas').getSourceImage() as HTMLImageElement);
      air.light(this.lit);
      const colours = blank();
      air.paint(colours.getContext('2d')!, 0, 0, near);
      map = blank();
      const context = map.getContext('2d')!;
      context.drawImage(day, 0, 0);
      context.globalCompositeOperation = 'multiply';
      context.drawImage(colours, 0, 0);
      made.set(key, map);
      return map;
    };
  }

  /** The whole town, without its people, drawn once for the maps. */
  private picture() {
    const canvas = document.createElement('canvas');
    canvas.width = TOWN.w;
    canvas.height = TOWN.h;
    const context = canvas.getContext('2d')!;
    const sheet = (key: string) => this.textures.get(key).getSourceImage() as HTMLImageElement;
    context.drawImage(sheet('ground'), 0, 0);
    for (const [name, x, y] of [...STANDING].sort((a, b) => a[3] - b[3])) {
      const [sx, sy, w, h, anchorX, anchorY] = TOWN.sprites[name];
      context.drawImage(sheet('atlas'), sx, sy, w, h, x - anchorX, y - anchorY, w, h);
    }
    // The Big Guest is large enough to be found on the map.
    const { x, y, w, h, anchor } = TOWN.guest;
    context.drawImage(sheet('guest'), 0, 0, w, h, x - anchor[0], y - anchor[1], w, h);
    return canvas;
  }

  /** Name the parts of the two sheets, using the sizes in town.json. */
  private addFrames() {
    const atlas = this.textures.get('atlas');
    for (const [name, [x, y, width, height]] of Object.entries(TOWN.sprites)) {
      atlas.add(name, 0, x, y, width, height);
    }
    const guest = this.textures.get('guest');
    TOWN.guest.faces.forEach((face, i) =>
      guest.add(face, 0, i * TOWN.guest.w, 0, TOWN.guest.w, TOWN.guest.h),
    );
    guest.add('bubble', 0, ...TOWN.guest.bubble);
    const chars = this.textures.get('chars');
    const { width, height } = FRAME;
    TOWN.people.forEach((look, i) => {
      for (let facing = 0; facing < 4; facing++) {
        for (let step = 0; step < 2; step++) {
          const x = (i * 2 + step) * width;
          chars.add(`${look}-${facing}-${step}`, 0, x, facing * height, width, height);
        }
      }
    });
  }
}
