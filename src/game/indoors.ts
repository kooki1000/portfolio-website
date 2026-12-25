/* Indoors: the way into a building and out again, and what there is to use inside. */
import type Phaser from 'phaser';
import { ROOMS, type RoomKey } from './data/rooms.ts';
import { TOWN } from './data/town.ts';
import { hits, type Point } from './logic/collision.ts';
import {
  ARRIVE,
  doorBy,
  groundIn,
  litFaces,
  openNear,
  OUTSIDE,
  pushes,
  roomAt,
  roomScript,
  spotsIn,
  type RoomWords,
} from './logic/rooms.ts';
import type { Script, Words } from './logic/script.ts';
import type { Spot } from './logic/spots.ts';
import type { Keys, Walker } from './logic/walker.ts';

/** Someone or something that can be used, in town or in a room. */
export type Usable = Spot & { verb: string };

export function createIndoors(options: {
  root: HTMLElement;
  walker: Walker;
  words: { bell: Words['bell']; rooms: Record<RoomKey, RoomWords> };
  dialogue: {
    say(script: () => Script, then?: () => void): void;
    close(): void;
    readonly open: boolean;
  };
  /** The walking keys being held. */
  keys(): Keys;
  /** Whether something is in the way of walking and talking. */
  away(): boolean;
  calm(): boolean;
  dark(): boolean;
  stamps(): ReadonlySet<string>;
  /** Ring the temple bell. */
  ring(): void;
  sound(name: 'door' | 'bell'): void;
  /** Called on the way in and out, so that the visit is kept. */
  keep(): void;
  game(): Phaser.Game;
}) {
  const { root, walker, words, dialogue } = options;
  const panel = root.querySelector<HTMLElement>('[data-indoors]')!;
  const prompt = root.querySelector<HTMLElement>('[data-prompt]')!;
  const name = panel.querySelector<HTMLElement>('[data-room-name]')!;
  const doors = TOWN.spots.filter(({ key }) => roomAt(ROOMS, key));
  let inside: { key: RoomKey; door: string; dark: boolean } | null = null;
  /** Whether the room's picture is still on its way. */
  let arriving = false;
  /** The thing in the room that is being told of. */
  let read: Usable | null = null;

  /** Say something about a thing, and keep note of it until the talk is over. */
  function tell(script: () => Script, thing: Usable) {
    dialogue.say(script, () => (read = null));
    // After, since saying it ends whatever was being said.
    read = thing;
  }

  const townSpot = (key: string) => TOWN.spots.find((spot) => spot.key === key)!;

  function goIn(door: string) {
    const key = roomAt(ROOMS, door)!;
    const room = ROOMS[key];
    const { x } = room.doors.find(({ town }) => town === door)!;
    const dark = options.dark();
    inside = { key, door, dark };
    dialogue.close();
    options.sound('door');
    // No frame runs while the picture is fetched, so the prompt at the door is put away here.
    prompt.hidden = true;
    walker.walkOn(groundIn(room, dark));
    // In through the door, facing up, and a few steps into the room.
    walker.jump(x, ARRIVE.from, 1);
    if (options.calm()) walker.jump(x, ARRIVE.to, 1);
    else walker.walkTo(x, ARRIVE.to);
    const { scene } = options.game();
    arriving = true;
    scene.run('room', { room: key });
    root.dataset.room = key;
    name.textContent = words.rooms[key].name;
    panel.hidden = false;
    options.keep();
  }

  /** Out to the town, by the door that was come in by or the one given. */
  function goOut(door = inside?.door) {
    if (!inside || !door) return;
    inside = null;
    arriving = false;
    dialogue.close();
    options.sound('door');
    const { x, y } = townSpot(door);
    walker.walkOn(TOWN);
    walker.jump(x, y, 0);
    const { scene } = options.game();
    scene.stop('room');
    scene.wake('town');
    delete root.dataset.room;
    panel.hidden = true;
    options.keep();
  }

  const button = panel.querySelector<HTMLButtonElement>('[data-way-out]')!;
  button.addEventListener('click', () => {
    button.blur();
    goOut();
  });

  return {
    goOut,

    /** Whether the visitor is in at a door and the room is not up yet. */
    get arriving() {
      return arriving;
    },

    /** The room is up: say what is said on coming in. */
    arrived() {
      if (!inside) return;
      arriving = false;
      const { key, dark } = inside;
      dialogue.say(() => ({ lines: words.rooms[key].enter[dark ? 'night' : 'day'] }));
    },

    /** Write the room's name again, in the page's new language. */
    reword() {
      if (inside) name.textContent = words.rooms[inside.key].name;
    },

    /** The building the visitor is in. */
    get room() {
      return inside?.key ?? null;
    },

    /** What is being read of indoors, from its top to its foot. */
    get reading() {
      if (!read) return null;
      const [, top, , height] = read.hit;
      return { top, bottom: top + height };
    },

    /** What can be used where the visitor is. */
    spots(): readonly Usable[] {
      return inside ? spotsIn(ROOMS[inside.key], inside.dark) : TOWN.spots;
    },

    /** Where the visitor is in the town: indoors, at the door they came in by. */
    position(): Point {
      return inside ? townSpot(inside.door) : walker;
    },

    /** Use something, if it is a door or a thing indoors. Returns whether it was. */
    use(thing: Usable): boolean {
      const { key } = thing;
      if (!inside) {
        if (!roomAt(ROOMS, key)) return false;
        goIn(key);
        return true;
      }
      const room = inside.key;
      const dark = options.dark();
      if (key.startsWith('out-')) goOut(key.slice(4));
      else if (key === 'bell') {
        // Said first, as it is rung from the day or night that is ending.
        tell(() => ({ lines: words.bell[dark ? 'day' : 'night'] }), thing);
        options.sound('bell');
        options.ring();
      } else {
        const stamps = litFaces(options.stamps());
        tell(() => roomScript(words.rooms[room], key, { dark, stamps }), thing);
      }
      return true;
    },

    /** Once a frame: the door, and the change from day to night. */
    tick() {
      if (options.away()) return;
      if (!inside) {
        if (dialogue.open) return;
        const keys = options.keys();
        const door = doors.find((spot) => pushes(keys, walker, spot));
        if (door) goIn(door.key);
        return;
      }
      const room = ROOMS[inside.key];
      if (walker.y >= OUTSIDE) {
        goOut(doorBy(room, walker.x));
        return;
      }
      const dark = options.dark();
      if (dark === inside.dark) return;
      // Other people are here now, and may be standing where the visitor is.
      inside.dark = dark;
      const ground = groundIn(room, dark);
      const { goal } = walker;
      walker.walkOn(ground);
      if (hits(ground, walker.x, walker.y)) {
        const at = openNear(ground, walker);
        walker.jump(at.x, at.y, walker.facing);
      }
      // A walk under way goes on, round whoever is here now.
      if (goal) walker.walkTo(goal.x, goal.y);
    },
  };
}
