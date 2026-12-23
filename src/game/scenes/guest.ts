/* The Big Guest on the grass beside the dumpling stalls: their picture, their shadow and, while they
   are hungry, the thought of a dumpling over their head. */
import Phaser from 'phaser';
import { TOWN } from '../data/town.ts';
import { OVERHEAD } from './light.ts';

export interface Pose {
  /** A name from TOWN.guest.faces. */
  face: string;
  /** Whether they are thinking of dumplings. */
  hungry: boolean;
  /** How far they are off the ground, in art pixels. */
  height?: number;
  /** How much wider and shorter than usual they are, as on landing. */
  squash?: number;
  /** Whether they have not come to town yet, as at the start of the opening. */
  away?: boolean;
}

export class BigGuest {
  private readonly shadow: Phaser.GameObjects.Graphics;
  private readonly image: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    const { x, y, w, h, anchor } = TOWN.guest;
    this.shadow = scene.add
      .graphics()
      .fillStyle(0x1e1038, 0.34)
      .fillRect(-34, -4, 68, 7)
      .fillRect(-27, -7, 54, 13)
      .setPosition(x, y - 1)
      .setDepth(y - 2);
    this.image = scene.add
      .image(x, y, 'guest', TOWN.guest.faces[0])
      .setOrigin(anchor[0] / w, anchor[1] / h)
      .setDepth(y);
    this.bubble = scene.add
      .image(x + 31, y - 66, 'guest', 'bubble')
      .setOrigin(0.5, 1)
      .setDepth(OVERHEAD + 1);
  }

  /** `bob` is how far the bubble has floated up or down. */
  draw({ face, hungry, height = 0, squash = 0, away = false }: Pose, bob: number) {
    const { x, y } = TOWN.guest;
    // High up, they throw a small faint shadow that grows as they come down.
    const near = Math.max(0.25, 1 - height / 300);
    this.shadow.setScale(near).setVisible(!away);
    this.image
      .setFrame(face)
      .setPosition(x, y - height)
      .setScale(1 + squash, 1 - squash)
      .setVisible(!away);
    this.bubble.setPosition(x + 31, y - 66 - height + bob).setVisible(hungry && !away);
  }

  /** Before they land, their shadow alone: from 0, not there, to 1, about to arrive. */
  loom(share: number) {
    if (share <= 0) return;
    this.shadow.setScale(0.2 + share * 0.5).setVisible(true);
  }
}
