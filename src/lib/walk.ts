/* Where the hero goes in the town, in art pixels on the 480 x 300 scene.
   A position is the top left of a 16 x 25 character frame. */
import type { SectionId } from './sections.ts';

/** Rows of a walking sheet. */
export const FACE = { down: 0, up: 1, left: 2, right: 3 } as const;

export type Face = (typeof FACE)[keyof typeof FACE];

export interface Point {
  x: number;
  y: number;
}

export interface Walker extends Point {
  face: Face;
  step: 0 | 1;
}

export const SPOTS: Record<SectionId, Point & { face: Face }> = {
  about: { x: 232, y: 198, face: FACE.up },
  business: { x: 300, y: 164, face: FACE.up },
  tech: { x: 197, y: 146, face: FACE.left },
  background: { x: 200, y: 172, face: FACE.left },
  beyond: { x: 192, y: 248, face: FACE.right },
  contact: { x: 255, y: 128, face: FACE.right },
};

/** The only column that crosses the water. */
export const BRIDGE_X = 232;
/** The lowest position that is still on the temple side of the water. */
export const NORTH_BANK_Y = 177;

/** Art pixels per step. */
const STRIDE = 8;

export function planRoute(from: Point, to: Point): Point[] {
  const end = { x: to.x, y: to.y };
  if (from.y <= NORTH_BANK_Y && to.y <= NORTH_BANK_Y) return [{ x: to.x, y: from.y }, end];
  return [{ x: BRIDGE_X, y: from.y }, { x: BRIDGE_X, y: to.y }, end];
}

const approach = (from: number, to: number) =>
  from + Math.max(-STRIDE, Math.min(STRIDE, to - from));

export class Hero {
  private here: Walker = { ...SPOTS.about, step: 0 };
  private path: Point[] = [];
  private restFace: Face = SPOTS.about.face;

  get walker(): Walker {
    return this.here;
  }

  headTo(id: SectionId): void {
    const spot = SPOTS[id];
    this.path = planRoute(this.here, spot);
    this.restFace = spot.face;
  }

  /** Takes one step. Returns false once the hero has arrived. */
  step(): boolean {
    const from = this.here;
    while (this.path.length && this.path[0].x === from.x && this.path[0].y === from.y) {
      this.path.shift();
    }

    const goal = this.path[0];
    if (!goal) {
      this.here = { ...from, face: this.restFace, step: 0 };
      return false;
    }

    const next: Walker = { ...from, step: from.step === 0 ? 1 : 0 };
    if (goal.x !== from.x) {
      next.x = approach(from.x, goal.x);
      next.face = goal.x < from.x ? FACE.left : FACE.right;
    } else {
      next.y = approach(from.y, goal.y);
      next.face = goal.y < from.y ? FACE.up : FACE.down;
    }
    this.here = next;
    return true;
  }
}
