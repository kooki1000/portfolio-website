/* Where the hero and companions go in the town, in art pixels on the 480 x 300 scene.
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
/** How many steps each companion walks behind the one in front. */
const FOLLOW_GAP = 3;
const PARTY_SIZE = 3;

export function planRoute(from: Point, to: Point): Point[] {
  const end = { x: to.x, y: to.y };
  if (from.y <= NORTH_BANK_Y && to.y <= NORTH_BANK_Y) return [{ x: to.x, y: from.y }, end];
  return [{ x: BRIDGE_X, y: from.y }, { x: BRIDGE_X, y: to.y }, end];
}

const approach = (from: number, to: number) =>
  from + Math.max(-STRIDE, Math.min(STRIDE, to - from));

export class Party {
  /** Where the hero has been, newest first. The companions stand on earlier entries. */
  private trail: Walker[];
  private path: Point[] = [];
  private restFace: Face = SPOTS.about.face;

  constructor() {
    const start = SPOTS.about;
    const length = (PARTY_SIZE - 1) * FOLLOW_GAP + 1;
    this.trail = Array.from({ length }, (_, i) => ({
      x: start.x,
      y: start.y + i * STRIDE,
      face: start.face,
      step: i % 2 === 0 ? 0 : 1,
    }));
  }

  /** The hero, then the companions. */
  get members(): Walker[] {
    return Array.from({ length: PARTY_SIZE }, (_, i) => this.trail[i * FOLLOW_GAP]);
  }

  headTo(id: SectionId): void {
    const spot = SPOTS[id];
    this.path = planRoute(this.trail[0], spot);
    this.restFace = spot.face;
  }

  /** Takes one step. Returns false once the hero has arrived. */
  step(): boolean {
    const head = this.trail[0];
    while (this.path.length && this.path[0].x === head.x && this.path[0].y === head.y) {
      this.path.shift();
    }

    const goal = this.path[0];
    if (!goal) {
      this.trail[0] = { ...head, face: this.restFace, step: 0 };
      return false;
    }

    const next: Walker = { ...head, step: head.step === 0 ? 1 : 0 };
    if (goal.x !== head.x) {
      next.x = approach(head.x, goal.x);
      next.face = goal.x < head.x ? FACE.left : FACE.right;
    } else {
      next.y = approach(head.y, goal.y);
      next.face = goal.y < head.y ? FACE.up : FACE.down;
    }
    this.trail = [next, ...this.trail.slice(0, -1)];
    return true;
  }
}
