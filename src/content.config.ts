import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { phrases } from './lib/phrases';
import { POPUP_PICTURES } from './lib/popups';

/* The wording of the information page: one YAML file per language in src/content/info/.
   A misspelled or missing key fails the build. */

/* With the places marked where a Japanese line may break. */
const text = z.string().min(1).transform(phrases);
const link = z.strictObject({ label: text, href: text });

/* What a project opens over the page, if it opens anything. Its links are the entry's. */
const popup = z.strictObject({
  /* Its address: /#code-climb opens it. */
  id: z.string().regex(/^[a-z-]+$/),
  picture: z.enum(POPUP_PICTURES),
  alt: text,
  /* Said under the picture. */
  note: text.optional(),
  rows: z.array(z.strictObject({ term: text, detail: text })).min(1),
});

const entry = z.strictObject({
  title: text,
  when: text,
  text,
  links: z.array(link).optional(),
  popup: popup.optional(),
});

const section = z.strictObject({
  title: text,
  /* A section shows whichever of these it has, in this order. */
  paragraphs: z.array(text).optional(),
  entries: z.array(entry).optional(),
  rows: z.array(z.strictObject({ term: text, detail: text, href: text.optional() })).optional(),
  note: text.optional(),
  /* The window beside the text on wide screens. */
  window: z.strictObject({
    title: text,
    caption: text,
    alt: text,
    links: z.array(link).optional(),
    labels: z.array(text).optional(),
  }),
});

const info = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/info' }),
  schema: z.strictObject({
    meta: z.strictObject({ title: text, description: text }),
    name: text,
    nameAlt: z.strictObject({ text, lang: text }),
    lead: text,
    seeking: text.optional(),
    buttons: z.array(link),
    ui: z.strictObject({
      sections: text,
      language: text,
      game: text,
      play: text,
      forLaptop: text,
      /* On a project that opens a popup, and in the popup. */
      more: text,
      close: text,
    }),
    /* The page shown at an address that has none. */
    notFound: z.strictObject({ title: text, text, home: text }),
    sections: z.strictObject({
      about: section,
      afs: section,
      experience: section,
      business: section,
      activities: section,
      tech: section,
      background: section,
      beyond: section,
      contact: section,
    }),
  }),
});

/* The wording of the game page: one YAML file per language in src/content/game/. */
const lines = z.array(text).min(1);
/* Said one way by day and another by night. */
const byTime = z.strictObject({ day: lines, night: lines });

/* A room behind a door: its name, what is said on coming in and at each thing there. */
const room = <Things extends z.ZodRawShape, More extends z.ZodRawShape>(
  things: Things,
  more: More,
) => z.strictObject({ name: text, enter: byTime, lines: z.strictObject(things), ...more });

const rooms = z.strictObject({
  temple: room(
    { offering: lines, spares: lines, novice: lines, broom: lines },
    /* The Great Lantern, with none to all four of its faces lit. */
    { lantern: z.array(text).length(5) },
  ),
  inn: room({ keeper: byTime, book: lines, telescope: lines, shoes: lines, luggage: byTime }, {}),
  shop: room(
    { keeper: byTime, price: lines, map: lines, ledger: lines, crates: lines, floats: lines },
    { answers: z.array(z.strictObject({ label: text, reply: text })).length(2) },
  ),
  teahouse: room(
    { master: lines, dozing: lines, scroll: lines, kettle: lines, goBoard: lines, cards: byTime },
    {},
  ),
  farmhouse: room(
    {
      granny: lines,
      note: lines,
      cat: lines,
      tray: lines,
      blocks: lines,
      persimmons: lines,
      jar: lines,
    },
    {},
  ),
  workshop: room(
    {
      apprentice: lines,
      plan: lines,
      notebook: lines,
      shells: lines,
      ladder: byTime,
      water: lines,
    },
    {},
  ),
});

const game = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/game' }),
  schema: z.strictObject({
    meta: z.strictObject({ title: text, description: text }),
    place: text,
    menu: text,
    about: text,
    language: text,
    view: text,
    map: text,
    mapTitle: text,
    mapHint: text,
    openMap: text,
    youAreHere: text,
    close: text,
    places: z.strictObject({
      temple: text,
      courtyard: text,
      hilltop: text,
      rooftops: text,
      pond: text,
      inn: text,
      shop: text,
    }),
    games: z.strictObject({ merge: text, spark: text, koi: text, wish: text, stall: text }),
    /* The captions of the opening's five scenes. */
    opening: z.strictObject({ ready: text, shake: text, arrive: text, stall: text, feed: text }),
    /* What the Big Guest says, by how full they are. */
    guest: z.strictObject({ hungry: lines, better: lines, happy: lines, full: lines }),
    /* What some townsfolk say first while the Big Guest is hungry. */
    about_guest: z.strictObject({
      elder: text,
      child: text,
      guard: text,
      scholar: text,
      sellers: text,
    }),
    narrow: z.strictObject({ title: text, body: text }),
    talk: text,
    check: text,
    goIn: text,
    goOut: text,
    next: text,
    choose: text,
    stamps: text,
    play: text,
    notNow: text,
    back: text,
    /* The dumpling stall. */
    stall: z.strictObject({
      how: text,
      /** With {n} for the course and {total} for how many there are. */
      course: text,
      bells: text,
      /** With {n} for the rings left, for those who cannot see the bells. */
      rings: text,
      lanterns: text,
      tummy: text,
      cards: z.strictObject({
        secondSteamer: text,
        bigSteamer: text,
        tray: text,
        closer: text,
        secondCook: text,
      }),
      /** Names for the spare helper and for sending them to each step. */
      spare: text,
      send: z.strictObject({ cook: text, steamer: text, helper: text }),
      /** What the window at the foot of the screen says. */
      news: z.strictObject({
        pickOne: text,
        pickTwo: text,
        pickSpare: text,
        place: text,
        full1: text,
        full2: text,
        watch: text,
        trouble: text,
        missed: text,
        yawn: text,
        /** With {n} for the lanterns earned. */
        filled: text,
        fed: text,
        fedAgain: text,
      }),
      next: text,
      again: text,
      festival: text,
      replay: text,
      /** The first round's guide, one thing at a time, and the way out of it. */
      guide: z.strictObject({ line: text, pile: text, card: text, spot: text, bell: text }),
      skip: text,
    }),
    merge: z.strictObject({
      how: text,
      score: text,
      best: text,
      next: text,
      again: text,
      over: text,
      earned: text,
    }),
    spark: z.strictObject({
      how: text,
      lit: text,
      goal: text,
      best: text,
      again: text,
      result: text,
      short: text,
      earned: text,
    }),
    koi: z.strictObject({
      how: text,
      banked: text,
      best: text,
      left: text,
      turtle: text,
      /** The turtle's four moods, calmest first. */
      moods: z.array(text).length(4),
      cast: text,
      bank: text,
      bucket: text,
      start: text,
      caught: text,
      tipped: text,
      kept: text,
      again: text,
      over: text,
      missed: text,
      earned: text,
    }),
    wish: z.strictObject({
      how: text,
      tags: text,
      lanterns: text,
      over: text,
      all: text,
      goal: text,
    }),
    startOver: text,
    startAsk: text,
    keepGoing: text,
    parts: z.strictObject({ afternoon: text, evening: text, night: text }),
    settings: text,
    time: z.strictObject({ label: text, auto: text, day: text, night: text }),
    sound: z.strictObject({ label: text, on: text, off: text, music: text, effects: text }),
    news: z.strictObject({ evening: text, night: text }),
    ring: text,
    bell: z.strictObject({ day: lines, night: lines }),
    hint: text,
    hintGuest: text,
    festival: z.strictObject({
      /* The line said at each part of the show. */
      captions: z.strictObject({
        begin: text,
        wish: text,
        merge: text,
        mergeSmall: text,
        spark: text,
        koi: text,
        finale: text,
      }),
      skip: text,
      title: text,
      thanks: text,
      noSecrets: text,
      stay: text,
      again: text,
      /* What some townsfolk say once it has come. */
      afterwards: z.strictObject({ elder: text, child: text, guard: text, scholar: text }),
    }),
    secrets: z.strictObject({ count: text, whale: text, horse: text, ray: text, rocket: text }),
    arrival: lines,
    /* Said to a visitor who tries to leave town. */
    leaving: text,
    /* Every person and thing needs its lines, so a missing one fails the build. */
    lines: z.strictObject({
      sign: lines,
      well: lines,
      napcat: lines,
      cats: lines,
      /* The two hidden lanterns, alone and once both are found. */
      lanternA: lines,
      lanternAWon: lines,
      lanternB: lines,
      lanternBWon: lines,
      boat: lines,
      star: lines,
      chime0: lines,
      chime1: lines,
      chime2: lines,
      chime3: lines,
      elder: lines,
      child: lines,
      guard: lines,
      scholar: lines,
      merge: lines,
      mergeWon: lines,
      spark: lines,
      sparkWon: lines,
      koi: lines,
      koiWon: lines,
      wish: lines,
      wishWon: lines,
    }),
    rooms,
    dumplings: z.strictObject({
      ask: text,
      steamed: text,
      fried: text,
      afterSteamed: lines,
      afterFried: lines,
    }),
    loading: text,
    failed: text,
    needsScript: text,
  }),
});

export const collections = { info, game };
