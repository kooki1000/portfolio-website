import Phaser from 'phaser';
import atlasUrl from '../../assets/game/atlas.png?url';
import charsUrl from '../../assets/game/chars.png?url';
import groundUrl from '../../assets/game/ground.png?url';
import { TOWN } from '../data/town';

/** A character frame in chars.png. Each look has two walk frames across and four facings down. */
const FRAME = { width: 16, height: 25 };
const UP = 1;

/** The town, seen from above. */
export class TownScene extends Phaser.Scene {
  private failed = false;

  constructor(
    private readonly onReady: () => void,
    private readonly onFail: () => void,
  ) {
    super('town');
  }

  preload() {
    this.load.on('loaderror', () => (this.failed = true));
    this.load.image('ground', groundUrl);
    this.load.image('atlas', atlasUrl);
    this.load.image('chars', charsUrl);
  }

  create() {
    if (this.failed) {
      this.onFail();
      return;
    }
    this.addFrames();
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-1);
    for (const [name, x, y, depth] of TOWN.props) this.object(name, x, y, depth);
    TOWN.chimes.forEach(([x, y, depth], i) => this.object(`chime${i}`, x, y, depth));
    const [boatX, boatY] = TOWN.boat;
    this.object('boat', boatX, boatY, boatY + 1);
    for (const [look, x, y, facing] of TOWN.folk) this.person(look, x, y, facing);

    // The visitor's character, with two companions in a line behind.
    const [x, y] = TOWN.start;
    this.person('hero', x, y, UP);
    this.person('mage', x, y + 18, UP);
    this.person('knight', x, y + 36, UP);

    const camera = this.cameras.main;
    camera.setBounds(0, 0, TOWN.w, TOWN.h);
    const centre = () => camera.centerOn(x, y - 14);
    centre();
    this.scale.on(Phaser.Scale.Events.RESIZE, centre);
    this.onReady();
  }

  /** Name the parts of the two sheets, using the sizes in town.json. */
  private addFrames() {
    const atlas = this.textures.get('atlas');
    for (const [name, [x, y, width, height]] of Object.entries(TOWN.sprites)) {
      atlas.add(name, 0, x, y, width, height);
    }
    const chars = this.textures.get('chars');
    const { width, height } = FRAME;
    TOWN.people.forEach((look, i) => {
      for (let facing = 0; facing < 4; facing++) {
        chars.add(`${look}-${facing}`, 0, i * width * 2, facing * height, width, height);
      }
    });
  }

  /** A standing object, placed by the point that sits on the ground. */
  private object(name: string, x: number, y: number, depth: number) {
    const [, , , , anchorX, anchorY] = TOWN.sprites[name];
    this.add
      .image(x - anchorX, y - anchorY, 'atlas', name)
      .setOrigin(0)
      .setDepth(depth);
  }

  /** A character standing with its feet at (x, y), over a small shadow. */
  private person(look: string, x: number, y: number, facing: number) {
    this.add
      .graphics()
      .fillStyle(0x1e1038, 0.34)
      .fillRect(x - 6, y - 1, 13, 3)
      .fillRect(x - 4, y - 2, 9, 5)
      .setDepth(y);
    this.add
      .image(x - 8, y - 24, 'chars', `${look}-${facing}`)
      .setOrigin(0)
      .setDepth(y);
  }
}
