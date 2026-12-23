/* The lantern the visitor sent up in Lantern Merge joins the town's sky: it rises from the monk's
   table and drifts over the courtyard, throwing its shadow and, at night, its light. */
import Phaser from 'phaser';
import { TOWN } from '../data/town.ts';
import { pool } from './air.ts';
import { OVERHEAD } from './light.ts';

/** Where the lantern drifts, how high it floats and how long it takes to get there, in seconds. */
const PATH = { x: 528, y: 196, across: 34, down: 6 };
const HEIGHT = 46;
const RISE = 3;

export class SkyLantern {
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly image: Phaser.GameObjects.Image;
  private readonly spill: Phaser.GameObjects.Image;
  private readonly halo: Phaser.GameObjects.Image;
  private risen = 0;
  private seconds = 0;

  /** `flown` says whether it was up already when the town was opened. */
  constructor(scene: Phaser.Scene, flown: boolean) {
    this.risen = flown ? 1 : 0;
    if (!scene.textures.exists('sky light')) {
      scene.textures.addCanvas('sky light', pool(36, '255,190,110'));
    }
    const light = () =>
      scene.add.image(0, 0, 'sky light').setBlendMode(Phaser.BlendModes.SCREEN).setVisible(false);
    // The shadow lies on the ground, under anyone who walks over it.
    this.shadow = scene.add.ellipse(0, 0, 22, 9, 0x1e1038, 0.34).setDepth(0).setVisible(false);
    this.spill = light().setDepth(OVERHEAD + 0.4);
    this.halo = light().setDepth(OVERHEAD + 0.4);
    // Above everything that stands in the town, and lit from within after dark.
    this.image = scene.add
      .image(0, 0, 'atlas', 'skylantern')
      .setDepth(OVERHEAD + 0.5)
      .setVisible(false);
  }

  update(delta: number, flying: boolean, level: number, calm: boolean) {
    if (!flying) return;
    this.seconds += delta / 1000;
    this.risen = calm ? 1 : Math.min(1, this.risen + delta / 1000 / RISE);
    const up = this.risen * this.risen * (3 - 2 * this.risen);
    const t = calm ? 0 : this.seconds;
    const [, tableX, tableY] = TOWN.lights.find(([kind]) => kind === 'table')!;
    const ground = {
      x: Phaser.Math.Linear(tableX, PATH.x + Math.sin(t / 5) * PATH.across, up),
      y: Phaser.Math.Linear(tableY + 8, PATH.y + HEIGHT + Math.sin(t / 2.7) * PATH.down, up),
    };
    const x = Math.round(ground.x);
    const y = Math.round(ground.y - 16 - up * (HEIGHT - 16) + Math.sin(t * 1.3));
    const dark = Math.max(0, level * 2 - 1);
    this.image.setPosition(x, y).setVisible(true);
    this.shadow.setPosition(Math.round(ground.x + 8 * up), Math.round(ground.y)).setVisible(true);
    this.halo
      .setPosition(x, y)
      .setAlpha(0.45 * dark)
      .setVisible(dark > 0.01);
    this.spill
      .setPosition(x, Math.round(ground.y))
      .setAlpha(0.25 * dark)
      .setVisible(dark > 0.01);
  }
}
