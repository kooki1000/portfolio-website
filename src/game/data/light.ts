/* How each kind of light looks once the sun goes. Where the lights are comes from town.json. */

export interface Look {
  /** Down from the source, to where the light falls. */
  dy?: number;
  dx?: number;
  r: number;
  rgb: string;
  strength?: number;
  /** Whether it wavers like a flame. */
  flicker?: boolean;
}

export interface Kind {
  /** The pool of light it throws on the town at night. */
  pool: Look;
  /** A soft glow in the evening. */
  glow?: Look;
  /** A halo round the light itself at night. */
  halo?: Look;
}

const PANE: Kind = {
  pool: { dy: 6, r: 30, rgb: '150,96,46' },
  glow: { r: 15, rgb: '255,184,72', strength: 0.75, flicker: true },
  halo: { r: 14, rgb: '255,170,70', strength: 0.3 },
};

export const LIGHTS: Record<string, Kind> = {
  lamp: {
    pool: { dy: 8, r: 46, rgb: '190,126,60' },
    glow: { r: 20, rgb: '255,184,80', flicker: true },
    halo: { r: 17, rgb: '255,178,80', strength: 0.55, flicker: true },
  },
  pane: PANE,
  temple: { ...PANE, halo: { r: 15, rgb: '255,170,70', strength: 0.3 } },
  /** A hanging lantern, which only shines once its game's stamp is won. */
  string: {
    pool: { dy: 6, r: 24, rgb: '120,66,34', strength: 0.55 },
    glow: { r: 9, rgb: '255,152,64', flicker: true },
    halo: { dy: 1, r: 11, rgb: '255,150,70', strength: 0.55, flicker: true },
  },
  doorway: {
    pool: { dy: 13, r: 58, rgb: '190,130,62' },
    halo: { r: 30, rgb: '255,180,80', strength: 0.35 },
  },
  table: {
    pool: { r: 44, rgb: '180,118,56' },
    glow: { dx: -8, dy: -12, r: 20, rgb: '255,184,80', flicker: true },
    halo: { dy: -9, r: 34, rgb: '255,160,70', strength: 0.3 },
  },
  stall: { pool: { r: 36, rgb: '170,110,52' } },
  /** The bud on the Big Guest's head, which lights them up after dark. */
  bud: {
    pool: { dy: 46, r: 62, rgb: '214,176,112' },
    glow: { r: 13, rgb: '255,208,110', flicker: true },
    halo: { r: 18, rgb: '255,196,100', strength: 0.65, flicker: true },
  },
  door: { pool: { r: 26, rgb: '170,110,52' } },
  fire: {
    pool: { dy: 12, r: 44, rgb: '190,110,48' },
    glow: { dy: 2, r: 22, rgb: '255,150,60', flicker: true },
    halo: { r: 24, rgb: '255,150,60', strength: 0.6, flicker: true },
  },
  /** The two lanterns tucked out of the way glow faintly, as a hint. */
  hidden: { pool: { r: 18, rgb: '180,120,56', strength: 0.7 } },
  /** Touched on its own, one is still dim. */
  touched: {
    pool: { r: 24, rgb: '170,112,54' },
    glow: { r: 13, rgb: '255,200,110', strength: 0.45 },
    halo: { r: 11, rgb: '255,180,90', strength: 0.3 },
  },
  /** With both touched, the two shine together. */
  found: {
    pool: { r: 52, rgb: '196,134,62' },
    glow: { r: 28, rgb: '255,224,136', flicker: true },
    halo: { r: 24, rgb: '255,204,104', strength: 0.85, flicker: true },
  },
};

/** The visitor carries a little light of their own at night. */
export const VISITOR: Look = { dy: -8, r: 30, rgb: '110,82,52', strength: 0.8 };

/** The colours the town is multiplied by. */
export const AIR = {
  day: 'rgb(255,250,238)',
  /** Sunset, from the west side of town to the east. */
  west: 'rgb(255,222,196)',
  east: 'rgb(211,192,230)',
  night: 'rgb(74,86,156)',
} as const;
