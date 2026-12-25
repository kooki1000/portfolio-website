/* Starts the game on /game/ and /ja/game/. */
import Phaser from 'phaser';
import stampsUrl from '../assets/game/stamps.png?url';
import { DAY } from './data/day.ts';
import { FESTIVAL } from './data/festival.ts';
import type { SceneKey } from './data/opening.ts';
import type { RoomKey } from './data/rooms.ts';
import stallArt from './data/stall-art.json';
import { STALL } from './data/stall.ts';
import { TOWN } from './data/town.ts';
import { createGames, type GameTests } from './games/index.ts';
import { courseScore } from './games/stall.ts';
import type { GameHost } from './games/types.ts';
import { createIndoors, type Usable as Spot } from './indoors.ts';
import { hits } from './logic/collision.ts';
import { Day, partAt, type Mode, type Part } from './logic/day.ts';
import { Festival, partAtSecond, showFor, startOf } from './logic/festival.ts';
import { moodOf } from './logic/guest.ts';
import { Leaving } from './logic/leaving.ts';
import { Opening } from './logic/opening.ts';
import { gameAt, isBuilt, scriptFor, STAMPED, type GameKey, type Words } from './logic/script.ts';
import type { RoomWords } from './logic/rooms.ts';
import { byPond, Secrets, type SetPiece } from './logic/secrets.ts';
import { nearest, spotAt } from './logic/spots.ts';
import { takeOver } from './logic/words.ts';
import { coursesFilled } from './logic/stall.ts';
import { fitStall, viewAt, viewFor } from './logic/view.ts';
import type { Levels } from './logic/volume.ts';
import { facingTowards, NO_KEYS, Walker } from './logic/walker.ts';
import { RoomScene } from './scenes/room.ts';
import { TownScene } from './scenes/town.ts';
import type { ShowKey } from './data/festival.ts';
import { createDayPanel, type DayWords } from './ui/day-panel.ts';
import { createDialogue } from './ui/dialogue.ts';
import { createFestivalPanel } from './ui/festival.ts';
import { createHint } from './ui/hint.ts';
import { createHud } from './ui/hud.ts';
import { directionOf, heldKeys } from './ui/keys.ts';
import { createLanguageSwitch } from './ui/language.ts';
import { createOpeningPanel } from './ui/opening.ts';
import { createSettings } from './ui/settings.ts';
import { createSound } from './ui/sound.ts';
import {
  forgetVisit,
  keepLevel,
  keepOpened,
  keepSound,
  keepVisit,
  loadLevels,
  loadOpened,
  loadSound,
  loadVisit,
} from './ui/storage.ts';
import { setLine } from '../lib/marks.ts';

declare global {
  interface Window {
    /** For the browser tests. Each mini-game adds its own, under its key. */
    lanternTown?: GameTests & {
      /** Show a line as the game does. */
      setLine(element: Element, line: string): void;
      hero(): { x: number; y: number; walking: boolean };
      /** The building the visitor is in. */
      room(): string | null;
      walkTo(x: number, y: number): void;
      /** Run the walking on by this long at once, so that tests need not wait. */
      advance(seconds: number): void;
      /** Whether the music is going, and how high it and the effects are turned. */
      sound(): { music: boolean; levels: Levels };
      /** Where a point of the town, or of the room, is on the screen, in CSS pixels. */
      onScreen(x: number, y: number): { x: number; y: number };
      day: {
        state(): { clock: number; mode: Mode; level: number; part: Part };
        /** Move the festival day on. */
        pass(seconds: number): void;
      };
      festival: {
        /** Seconds into the show while it runs, and whether it has been had. */
        state(): { time: number | null; seen: boolean };
        /** Move the show on, so that tests need not wait. */
        advance(seconds: number): void;
      };
    };
  }
}

/** The chimes' sounds, in the order of their tones. */
const CHIMES = ['chime0', 'chime1', 'chime2', 'chime3'] as const;

/** Windows too small for the town. The same rule shows the card in GamePage.astro. */
const NARROW = '(max-width: 699px), (max-height: 439px) and (pointer: coarse)';

const root = document.querySelector<HTMLElement>('[data-game]')!;
const loading = root.querySelector<HTMLElement>('[data-loading]')!;
const failed = root.querySelector<HTMLElement>('[data-failed]')!;
const stage = root.querySelector<HTMLElement>('[data-canvas]')!;

function fail() {
  loading.hidden = true;
  failed.hidden = false;
  root.dataset.state = 'failed';
}

/** Call `changed` when the window moves to a screen of another pixel density. */
function watchDensity(changed: () => void) {
  matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
    'change',
    () => {
      changed();
      watchDensity(changed);
    },
    { once: true },
  );
}

function start() {
  const view = () => viewFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  const first = view();
  const words = JSON.parse(root.querySelector('[data-words]')!.textContent!) as Words &
    DayWords & {
      arrival: string[];
      startOver: string;
      startAsk: string;
      keepGoing: string;
      /** What is said to a visitor who tries to leave town. */
      leaving: string;
      /** What is said when the clock reaches evening and night. */
      news: Record<Exclude<Part, 'afternoon'>, string>;
      /** The pointer toward the next stamp, with {place} for where. */
      hint: string;
      /** The same pointer while the Big Guest is still hungry. */
      hintGuest: string;
      places: Record<string, string>;
      /** The captions of the festival's parts, one with another for a temple without its stamp. */
      festival: Record<ShowKey | 'mergeSmall', string>;
      /** The captions of the opening. */
      opening: Record<SceneKey, string>;
      /** The prompts at a door, and the rooms behind the doors. */
      goIn: string;
      goOut: string;
      rooms: Record<RoomKey, RoomWords>;
    };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia(NARROW);
  const walker = new Walker(TOWN, TOWN.start[0], TOWN.start[1], 1);
  const keys = heldKeys();
  let zoom = first.zoom;
  let scroll = { x: 0, y: 0 };
  /** What the visitor is walking up to. */
  let heading: Spot | null = null;
  const leaving = new Leaving(TOWN.edge);
  /** What the prompt is offering. */
  let offered: Spot | undefined;
  /** The mini-game that has the screen, if one has. */
  let playing: GameKey | null = null;

  // A returning visitor carries on where they were.
  const visit = loadVisit();
  const stamps = new Set(visit?.stamps);
  const best: Record<string, number> = { ...visit?.best };
  if (visit && !hits(TOWN, visit.x, visit.y)) walker.jump(visit.x, visit.y, 0);
  const day = new Day(visit?.clock, visit?.time);
  const secrets = new Secrets(visit?.secrets, visit?.lanterns);
  const festival = new Festival(visit?.festival);
  /** The most lanterns earned at each course of the dumpling stall. */
  const courses = () => STALL.courses.map((_, i) => best[courseScore(i)] ?? 0);
  /** Whether every course has been filled, which brings the festival. */
  const fed = () => coursesFilled(courses()) === STALL.courses.length;
  /** The games the visitor has played, each of which adds its part to the festival's show. */
  const played = new Set(visit?.played);
  const hasPlayed = (game: string) => played.has(game) || stamps.has(game) || (best[game] ?? 0) > 0;
  /** The part of the day the visitor has been told of. */
  let told = partAt(day.clock);
  const opening = new Opening();
  /** How the Big Guest feels. */
  const mood = () => moodOf(coursesFilled(courses()), festival.seen);
  // A first visit is kept only once the welcome is over, so that a visitor who leaves during it is
  // welcomed again. The opening is not shown again once it has ended.
  let welcomed = !!visit;
  const keep = () => {
    if (!welcomed) return;
    const { clock } = day;
    // The show's night is not the visitor's choice, so it is not what is kept.
    const time = festival.choice ?? day.mode;
    // Indoors, the next visit starts at the building's door.
    const { x, y } = indoors.position();
    keepVisit({
      x,
      y,
      stamps: [...stamps],
      best,
      clock,
      time,
      secrets: [...secrets.found],
      lanterns: [...secrets.lanterns],
      festival: festival.seen,
      played: [...played],
    });
  };
  addEventListener('pagehide', keep);

  const sound = createSound({
    on: loadSound(),
    levels: loadLevels(),
    light: () => day.shown(calm.matches),
    hushed: () => narrow.matches || root.dataset.state !== 'ready',
  });

  const dialogue = createDialogue(root, {
    instant: () => calm.matches,
    spoke: () => sound.play('talk'),
    act(action) {
      if (action === 'argue') setOff(secrets.argue());
      else if (action === 'forget') {
        welcomed = false;
        forgetVisit();
        location.reload();
      } else play(action);
    },
  });
  const prompt = root.querySelector<HTMLButtonElement>('[data-prompt]')!;
  const message = root.querySelector<HTMLElement>('[data-message]')!;
  /** The windows along the top, which the prompt keeps out from under. */
  const corners = root.querySelectorAll<HTMLElement>('.place, .commands, [data-indoors]');
  const dayPanel = createDayPanel(root, words);
  const hint = createHint(root);
  function changeTime(change: () => void) {
    change();
    dayPanel.hush();
    dayPanel.show(day.part, day.mode);
    keep();
  }
  const openingPanel = createOpeningPanel(root, words.opening, {
    onSkip: () => {
      opening.skip();
      welcome();
    },
    onNext: () => goOn(),
  });

  /** The opening is over, watched or skipped: the visitor is told what to do. */
  function welcome() {
    keepOpened();
    openingPanel.end();
    greet();
  }

  function greet() {
    dialogue.say(
      () => ({ lines: words.arrival }),
      () => {
        welcomed = true;
        keep();
      },
    );
  }

  /** Go on to the opening's next scene without waiting for it. */
  function goOn() {
    if (opening.next()) welcome();
  }

  const settings = createSettings(root, {
    // Whatever is being said stays: a visitor may only be changing its language.
    onOpen() {
      keys.clear();
      heading = null;
      walker.stop();
      prompt.hidden = true;
    },
    onTime: (mode) => changeTime(() => (day.mode = mode)),
    onClose: () => dialogue.refocus(),
    sound: sound.on,
    onSound(on) {
      sound.set(on);
      keepSound(on);
      // So that switching it on is heard at once: a tone that small speakers can carry.
      sound.play('tag');
    },
    levels: sound.levels,
    onLevel(kind, level) {
      sound.setLevel(kind, level);
      keepLevel(kind, level);
    },
    // The music is heard as its slider moves. The effects give a tone to judge theirs by.
    onLevelSet(kind) {
      if (kind === 'effects') sound.play('tag');
    },
    onStartOver() {
      dialogue.say(() => ({
        lines: [words.startAsk],
        // Keeping comes first, so that a stray Enter loses nothing.
        choices: [
          { label: words.keepGoing, lines: [] },
          { label: words.startOver, lines: [], action: 'forget' },
        ],
      }));
    },
  });

  const indoors = createIndoors({
    root,
    walker,
    words,
    dialogue,
    keys: () => keys.current(),
    away: () => away(),
    calm: () => calm.matches,
    dark: () => day.dark,
    stamps: () => stamps,
    ring: () => changeTime(() => day.ring()),
    sound: (name) => sound.play(name),
    keep,
    game: () => game,
  });

  const toScreen = (x: number, y: number) => ({
    x: (x - scroll.x) * zoom,
    y: (y - scroll.y) * zoom,
  });
  /** Whether the town can be seen, with no game or map over it. The settings leave it in sight. */
  const seen = () => !playing && !document.querySelector('dialog[open]:not([data-settings])');
  /** Whether something is in the way of walking and talking. */
  const away = () =>
    !!playing ||
    opening.running ||
    festival.running ||
    narrow.matches ||
    indoors.arriving ||
    !!document.querySelector('dialog[open]');
  const inReach = (spot: Spot) => Math.hypot(walker.x - spot.x, walker.y - spot.y) < spot.r;

  function use(spot: Spot) {
    heading = null;
    const [x, y, w, h] = spot.hit;
    walker.lookAt(x + w / 2, y + h / 2);
    if (indoors.use(spot)) return;
    const touched = secrets.lanterns.size;
    const pieces = secrets.use(spot.key);
    if (secrets.lanterns.size > touched) sound.play('twinkle');
    // After the touch, so that the second lantern is bright as soon as it is found.
    const paired = secrets.found.has('lanterns');
    // As things stand now, should it have to be said again in another language.
    const [won, over, feeling] = [new Set(stamps), festival.seen, mood()];
    // What a secret sets off is told as well as shown. The rocket is news enough by itself.
    const told = pieces.flatMap(({ kind }) =>
      kind === 'horse' || kind === 'ray' || kind === 'rocket' ? [kind] : [],
    );
    const rocket = told.includes('rocket');
    dialogue.say(() => {
      const script = scriptFor(spot.key, words, won, over, feeling, paired);
      const news = told.map((kind) => words.secrets[kind]);
      return { ...script, lines: rocket ? news : [...script.lines, ...news] };
    });
    setOff(pieces);
  }

  /** Show what has been set off, count it and keep it. */
  function setOff(pieces: SetPiece[]) {
    if (!pieces.length && secrets.found.size === counted) return;
    for (const piece of pieces) {
      if (town.setOff(piece)) sound.play(piece.kind === 'swing' ? CHIMES[piece.chime] : piece.kind);
    }
    if (secrets.found.size > counted) sound.play('secret');
    counted = secrets.found.size;
    hud.secrets(counted);
    keep();
  }

  /**
   * The Big Guest until they are fed. After that, the nearest keeper of a game that has not given its
   * stamp.
   */
  function nextStop() {
    if (!fed() && !festival.seen) return TOWN.spots.find(({ key }) => key === 'guest');
    const stamped: readonly string[] = STAMPED;
    const open = TOWN.spots.filter(({ key }) => stamped.includes(key) && !stamps.has(key));
    const far = (spot: Spot) => Math.hypot(walker.x - spot.x, walker.y - spot.y);
    return open.sort((a, b) => far(a) - far(b))[0];
  }

  /** Walk up to someone or something, and use it on arriving. */
  function approach(spot: Spot) {
    heading = spot;
    leaving.click(null);
    walker.walkTo(spot.x, spot.y);
  }

  function showHint() {
    const quiet = root.dataset.state !== 'ready' || away() || dialogue.open || !!indoors.room;
    const spot = quiet ? undefined : nextStop();
    if (!spot) {
      hint.hide();
      return;
    }
    const [x, y, w, h] = spot.hit;
    const at = toScreen(x + w / 2, y + h / 2);
    const place = TOWN.places.find(([game]) => game === spot.key)?.[1];
    const line = place ? words.hint.replace('{place}', words.places[place]) : words.hintGuest;
    hint.point(at.x, at.y, line, underfoot());
  }

  /** While something is offered, where it and the visitor are on the screen, to be left in sight. */
  function underfoot() {
    if (!offered) return [];
    const box = ([x, y, w, h]: readonly number[]) => {
      const from = toScreen(x, y);
      const to = toScreen(x + w, y + h);
      return { left: from.x, top: from.y, right: to.x, bottom: to.y };
    };
    // A character stands on its feet, some 24 art pixels tall.
    return [box(offered.hit), box([walker.x - 9, walker.y - 24, 18, 28])];
  }
  hint.button.addEventListener('click', () => {
    hint.button.blur();
    const spot = nextStop();
    if (spot) approach(spot);
  });

  /** Move the day on, and tell of dusk and nightfall as the visitor comes to see them. */
  function passTime(seconds: number) {
    // The festival day begins once the opening is over.
    if (!narrow.matches && !opening.running) day.pass(seconds);
    if (seen()) day.follow(seconds, calm.matches);
    dayPanel.show(day.part, day.mode);
    const now = partAt(day.clock);
    if (!seen() || now === told || now === 'afternoon') return;
    told = now;
    if (day.mode === 'auto' && !festival.running) dayPanel.tell(() => words.news[now]);
    keep();
  }

  const festivalPanel = createFestivalPanel(root, words.festival, {
    onSkip: endFestival,
    onReplay() {
      if (!away() && !indoors.room) beginFestival();
    },
  });

  function beginFestival() {
    heading = null;
    keys.clear();
    walker.stop();
    dialogue.close();
    prompt.hidden = true;
    hint.hide();
    // The festival is held at night, whatever the visitor had the clock at.
    festival.start(day.mode, showFor(hasPlayed));
    sound.play('bell');
    changeTime(() => {
      day.pass(DAY.end);
      day.mode = 'auto';
    });
    festivalPanel.begin();
  }

  function endFestival() {
    const choice = festival.end();
    changeTime(() => (day.mode = choice ?? day.mode));
    festivalPanel.replayable(true);
    festivalPanel.end(secrets.found.size, stamps);
  }

  /** Begin the show once it is due, move it along and end it. It waits for the visitor to be outside. */
  function holdFestival(seconds: number) {
    if (narrow.matches) return;
    if (festival.advance(seconds)) endFestival();
    const outside = !indoors.room && !away() && !dialogue.open && root.dataset.state === 'ready';
    const ready = fed() && outside;
    if (festival.due(seconds, ready)) beginFestival();
    if (festival.time === null) return;
    const { key } = partAtSecond(festival.time, festival.parts);
    festivalPanel.say(key === 'merge' && !stamps.has('merge') ? 'mergeSmall' : key);
  }

  /** What the prompt reads for each way of using something. */
  function reads(verb: string) {
    const verbs: Record<string, string> = {
      Talk: prompt.dataset.talk!,
      Check: prompt.dataset.check!,
      Ring: words.ring,
      Enter: words.goIn,
      Out: words.goOut,
    };
    return verbs[verb] ?? verbs.Talk;
  }

  /**
   * Where the foot of the prompt goes: over the thing, unless that would cut it off at the top of the
   * screen or put it under a corner window, as for things high on a room's back wall. Then it comes
   * down to where all of it shows.
   */
  function clearOfCorners(at: { x: number; y: number }, half: number, height: number) {
    let foot = Math.max(at.y, height + 8);
    for (const corner of corners) {
      const { width, left, right, top, bottom } = corner.getBoundingClientRect();
      // A window that is put away has no width.
      const under = width && at.x - half < right + 6 && at.x + half > left - 6;
      if (under && foot - height < bottom + 6 && foot > top) foot = bottom + height + 8;
    }
    return foot;
  }

  /** Show "Talk", "Check" or the like over whatever is in reach. */
  function showPrompt() {
    const spot =
      dialogue.open || walker.walking || away()
        ? undefined
        : nearest(indoors.spots(), walker.x, walker.y);
    prompt.hidden = !spot;
    offered = spot;
    if (!spot) return;
    const [x, y, w] = spot.hit;
    // Above the little lantern, where there is one.
    const at = toScreen(x + w / 2, y - (spot.verb === 'Play' ? 18 : 6));
    // Keepers of games that are not built yet only talk.
    const verb = isBuilt(gameAt(spot.key)) ? words.play : reads(spot.verb);
    if (prompt.textContent !== `${verb} ⏎`) prompt.textContent = `${verb} ⏎`;
    const bottom = clearOfCorners(at, prompt.offsetWidth / 2, prompt.offsetHeight);
    prompt.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(bottom)}px) translate(-50%, -100%)`;
  }

  /**
   * Every game wins its stamp here. The stamp lights that game's lanterns and brings evening closer.
   * Returns false if the visitor had it already.
   */
  function award(key: string) {
    if (stamps.has(key)) return false;
    stamps.add(key);
    day.pass(DAY.stamp);
    sound.play('stamp');
    hud.stamps(stamps);
    keep();
    return true;
  }

  const host: GameHost = {
    // A game waits while the settings are open over it.
    away: () => narrow.matches || settings.open,
    calm: () => calm.matches,
    stamped: (key) => stamps.has(key),
    festive: () => festival.seen,
    award,
    sound: (name, pitch) => sound.play(name, pitch),
    score(key, score) {
      if (score > (best[key] ?? 0)) {
        best[key] = score;
        keep();
        if (!festival.seen && fed()) festivalPanel.waiting();
      }
      return best[key] ?? 0;
    },
  };
  const miniGames = createGames(root, host);

  function play(key: GameKey) {
    playing = key;
    played.add(key);
    heading = null;
    keys.clear();
    // In case a walk was under way.
    walker.stop();
    prompt.hidden = true;
    root.dataset.playing = key;
    resize();
    miniGames[key].open();
    game.scene.start(key);
  }

  function leave() {
    if (!playing) return;
    const key = playing;
    playing = null;
    delete root.dataset.playing;
    miniGames[key].close();
    game.scene.stop(key);
    resize();
    (document.activeElement as HTMLElement | null)?.blur();
    keep();
  }

  const hud = createHud(root, {
    blocked: () => !!playing || opening.running || festival.running || settings.open,
    onOpen() {
      keys.clear();
      heading = null;
      dialogue.close();
      prompt.hidden = true;
    },
    onJump(game) {
      indoors.goOut();
      const [, , x, y] = TOWN.places.find(([key]) => key === game)!;
      // Turn to face whoever runs the game there.
      const [, folkX, folkY] = TOWN.folk.find((person) => person[4] === game)!;
      walker.jump(x, y, facingTowards(folkX - x, folkY - y));
      keep();
    },
  });

  /** How many secrets the screen shows as found. */
  let counted = secrets.found.size;
  let wasMoving = false;
  /** The whole town as the maps show it, at a level of dark. */
  let mapAt: (level: number) => HTMLCanvasElement;
  let mapped: HTMLCanvasElement | null = null;
  /** The town and the rooms hold still while the map is open or something is being said. */
  const walking = () => (away() || dialogue.open ? NO_KEYS : keys.current());
  const town = new TownScene(walker, {
    keys: walking,
    calm: () => calm.matches,
    stamped: (key) => stamps.has(key),
    lanterns: () => secrets.lanterns,
    level: () => (opening.running ? opening.level(calm.matches) : day.shown(calm.matches)),
    // The opening's last scene is a glimpse of the festival's finale.
    festival: () =>
      opening.running && opening.scene === 'feed'
        ? { show: startOf('finale') + opening.time!, on: true, parts: FESTIVAL.show }
        : { show: festival.time, on: festival.on, parts: festival.parts },
    view: (visitor) =>
      opening.running ? opening.view(calm.matches) : festival.view(visitor, calm.matches),
    opening: () => (opening.running ? { key: opening.scene, time: opening.time! } : null),
    mood,
    sound: (name) => sound.play(name),
    bang: () => sound.play('firework'),
    seen,
    indoors: () => !!indoors.room,
    ready(map) {
      loading.hidden = true;
      root.style.setProperty('--stamps', `url("${stampsUrl}")`);
      mapAt = map;
      hud.ready();
      settings.opener.hidden = false;
      hud.stamps(stamps);
      hud.secrets(secrets.found.size);
      festivalPanel.replayable(festival.seen);
      if (visit) keep();
      else if (loadOpened()) greet();
      else {
        opening.start();
        openingPanel.begin();
        openingPanel.say(opening.scene);
      }
      root.dataset.state = 'ready';
      sound.tune();
    },
    fail,
    frame,
  });
  const room = new RoomScene(walker, {
    keys: walking,
    calm: () => calm.matches,
    dark: () => day.dark,
    stamps: () => stamps,
    ready() {
      // Not if the visitor has left again before the picture came.
      if (!indoors.room) return;
      game.scene.sleep('town');
      indoors.arrived();
    },
    reading: () => indoors.reading,
    clear: () => (message.hidden ? Infinity : message.getBoundingClientRect().top / zoom),
    fail,
    frame,
  });
  /** What happens every frame, in town or indoors. */
  function frame(x: number, y: number, milliseconds: number) {
    scroll = { x, y };
    if (heading && !walker.walking) {
      if (inReach(heading)) use(heading);
      else heading = null;
    }
    indoors.tick();
    // The opening waits with the town while the window is too small for it.
    if (opening.running && !narrow.matches) {
      if (opening.advance(milliseconds / 1000)) welcome();
      else openingPanel.say(opening.scene);
    }
    if (!indoors.room && !away() && !dialogue.open) {
      if (leaving.tries(walker, keys.current(), walker.walking)) {
        dialogue.say(() => ({ lines: [words.leaving] }));
      }
    }
    passTime(milliseconds / 1000);
    holdFestival(milliseconds / 1000);
    dialogue.update(milliseconds);
    // Standing about by the pond, with nothing open or being said.
    const still = !walker.moving && !away() && !dialogue.open && !indoors.room;
    const passing = secrets.wait(milliseconds / 1000, still, byPond(walker, TOWN.pond));
    if (passing.length) {
      dayPanel.tell(() => words.secrets.whale);
      setOff(passing);
    }
    showPrompt();
    showHint();
    // The maps turn with the light.
    const map = mapAt?.(day.shown(calm.matches)) ?? null;
    if (map && map !== mapped) hud.picture((mapped = map));
    hud.update(zoom, x, y, indoors.position());
    if (wasMoving && !walker.moving) keep();
    wasMoving = walker.moving;
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: stage,
    width: first.width,
    height: first.height,
    backgroundColor: '#241a3c',
    pixelArt: true,
    banner: false,
    // Sounds are short tones made in code, in ui/sound.ts, so Phaser's sound system is not needed.
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: first.zoom },
    scene: [town, room, ...Object.values(miniGames).map(({ scene }) => scene)],
    callbacks: {
      // Without WebGL, Phaser draws on a 2D canvas, and learns which blend modes that has too late
      // to use them: the night layer would be painted over the town, hiding it. All browsers have
      // these two.
      postBoot({ renderer }) {
        if (renderer.type !== Phaser.CANVAS) return;
        const { blendModes } = renderer as Phaser.Renderer.Canvas.CanvasRenderer;
        blendModes[Phaser.BlendModes.MULTIPLY] = 'multiply';
        blendModes[Phaser.BlendModes.SCREEN] = 'screen';
      },
    },
  });

  /** The town's view, or a closer one for the stall, whose small picture would be lost in it. */
  function current() {
    const town = view();
    if (playing !== 'stall') return town;
    const [width, height] = [window.innerWidth, window.innerHeight];
    const dpr = window.devicePixelRatio || 1;
    const { pixel, sides } = fitStall(width, height, dpr, stallArt.layout.size, town.pixel);
    root.dataset.stallSides = String(sides);
    return viewAt(width, height, dpr, pixel);
  }

  const resize = () => {
    // A phone turned on its side and back passes through here too.
    if (window.innerWidth === 0) return;
    const next = current();
    zoom = next.zoom;
    // Resize first. resize() leaves the canvas's CSS size alone at a zoom of 1; setZoom() writes it.
    game.scale.resize(next.width, next.height);
    game.scale.setZoom(next.zoom);
  };
  window.addEventListener('resize', resize);
  watchDensity(resize);
  // An open map would leave the card for narrow windows unclickable behind it.
  narrow.addEventListener('change', () => {
    if (narrow.matches) root.querySelector<HTMLDialogElement>('dialog[open]')?.close();
    sound.tune();
  });

  for (const button of root.querySelectorAll('[data-leave]')) {
    button.addEventListener('click', leave);
  }
  // Once the show has been had it does not begin by itself, so the stall's button plays it again.
  // The stall has been left by the time this runs.
  root.querySelector('[data-stall-festival]')!.addEventListener('click', () => {
    if (festival.seen && !away() && !indoors.room) beginFestival();
  });
  /** A place on the screen, measured in art pixels from its middle, as the games measure. */
  const fromMiddle = (event: MouseEvent) => {
    const box = game.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) / zoom + Math.floor(-game.scale.width / 2),
      y: (event.clientY - box.top) / zoom + Math.floor(-game.scale.height / 2),
    };
  };
  stage.addEventListener('pointermove', (event) => {
    if (playing) miniGames[playing].move?.(fromMiddle(event));
  });
  stage.addEventListener('pointerdown', (event) => {
    if (!playing || !miniGames[playing].down || event.button !== 0) return;
    // So that letting go is noticed wherever the pointer has got to.
    stage.setPointerCapture(event.pointerId);
    miniGames[playing].down!(fromMiddle(event));
  });
  stage.addEventListener('pointerup', (event) => {
    if (playing && event.button === 0) miniGames[playing].up?.(fromMiddle(event));
  });

  // Click to walk. Clicking a person or a thing walks up to it and uses it.
  stage.addEventListener('click', (event) => {
    (document.activeElement as HTMLElement | null)?.blur();
    // Nor while a room is on its way in: the click would be kept, and walked to once inside.
    if (festival.running || indoors.arriving) return;
    if (opening.running) {
      goOn();
      return;
    }
    if (playing) {
      miniGames[playing].click?.(fromMiddle(event));
      return;
    }
    // While there is more to read, a click reads on.
    if (dialogue.unfinished) {
      dialogue.advance();
      return;
    }
    dialogue.close();
    const box = game.canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / zoom + scroll.x;
    const y = (event.clientY - box.top) / zoom + scroll.y;
    const spot = spotAt(indoors.spots(), x, y);
    if (spot && inReach(spot)) {
      use(spot);
      return;
    }
    if (spot) approach(spot);
    else {
      heading = null;
      leaving.click(indoors.room ? null : { x, y });
      walker.walkTo(x, y);
    }
  });

  prompt.addEventListener('click', () => {
    // Before it is hidden, so that an Enter pressed at once does not press it again.
    prompt.blur();
    const spot = nearest(indoors.spots(), walker.x, walker.y);
    if (spot) use(spot);
  });

  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (playing) {
      // With the settings open, Escape closes them and the game goes on.
      if (event.code === 'Escape' && !settings.open) leave();
      return;
    }
    if (opening.running) {
      if (event.code === 'Escape') {
        if (!event.repeat) {
          opening.skip();
          welcome();
        }
        return;
      }
      // A focused button or link answers Enter and Space by itself.
      if (document.activeElement?.matches('a, button') && event.code !== 'ArrowRight') return;
      if (!['Enter', 'Space', 'ArrowRight', 'KeyE'].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) goOn();
      return;
    }
    if (festival.time !== null && event.code === 'Escape') {
      // Not in its first moment, so that an Escape too many on leaving a game does not skip it.
      if (!event.repeat && festival.time > 0.6) {
        // Or the same press would close the card as it opens.
        event.preventDefault();
        endFestival();
      }
      return;
    }
    if (away()) return;
    const direction = directionOf(event.code);
    if (event.code === 'Escape') {
      // Ends a talk, or else leaves the building.
      if (indoors.room && !dialogue.open) indoors.goOut();
      else dialogue.close();
    } else if (event.code === 'KeyN') {
      if (!event.repeat) changeTime(() => day.cycle());
    } else if (dialogue.choosing && direction) {
      // The answers sit in a column, or in a row in short windows.
      event.preventDefault();
      dialogue.move(direction === 'up' || direction === 'left' ? -1 : 1);
    } else if (direction && !event.repeat) {
      // Walking off ends a talk.
      heading = null;
      dialogue.close();
    } else if (['Enter', 'Space', 'KeyE'].includes(event.code)) {
      const focused = document.activeElement;
      const control = focused?.matches('a, button');
      // A focused button or link answers Enter and Space by itself.
      if (control && event.code !== 'KeyE') return;
      event.preventDefault();
      if (event.repeat) return;
      if (dialogue.choosing) {
        if (dialogue.pointed) (focused as HTMLElement).click();
        else dialogue.refocus();
      } else if (dialogue.open) dialogue.advance();
      else {
        const spot = nearest(indoors.spots(), walker.x, walker.y);
        if (spot) use(spot);
      }
    }
  });

  // The other language is taken up where the visitor is. Most of what the script has written is
  // written again at the next frame. The rest is written here.
  createLanguageSwitch(root, {
    ready: () => root.dataset.state === 'ready',
    changed() {
      takeOver(words, JSON.parse(root.querySelector('[data-words]')!.textContent!));
      dialogue.reword();
      dayPanel.reword(day.part, day.mode);
      indoors.reword();
      festivalPanel.reword();
      hud.stamps(stamps);
      hud.secrets(secrets.found.size);
      for (const each of Object.values(miniGames)) each.reword?.();
    },
  });

  window.lanternTown = {
    setLine,
    hero: () => ({ x: walker.x, y: walker.y, walking: walker.walking }),
    room: () => indoors.room,
    walkTo(x, y) {
      dialogue.close();
      walker.walkTo(x, y);
    },
    advance(seconds) {
      for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60, NO_KEYS);
    },
    onScreen: toScreen,
    sound: () => ({ music: sound.playing, levels: { ...sound.levels } }),
    day: {
      state: () => ({ clock: day.clock, mode: day.mode, level: day.level, part: day.part }),
      pass: (seconds) => day.pass(seconds),
    },
    festival: {
      state: () => ({ time: festival.time, seen: festival.seen }),
      advance(seconds) {
        if (festival.advance(seconds)) endFestival();
      },
    },
    ...(Object.fromEntries(
      Object.entries(miniGames).map(([key, { tests }]) => [key, tests]),
    ) as unknown as GameTests),
  };
}

/** Start the town, or wait until the window is large enough for it. */
function begin() {
  const narrow = matchMedia(NARROW);
  if (narrow.matches) {
    root.dataset.state = 'waiting';
    narrow.addEventListener('change', begin, { once: true });
    return;
  }
  root.dataset.state = 'loading';
  try {
    start();
  } catch (error) {
    console.error(error);
    fail();
  }
}

begin();
