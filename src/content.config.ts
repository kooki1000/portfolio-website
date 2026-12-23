import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { phrases } from './lib/phrases';

/* The wording of the information page: one YAML file per language in src/content/info/.
   A misspelled or missing key fails the build. */

const text = z.string().min(1);
/* Text long enough to run over a line, with the places where a Japanese one may break. Names and
   labels that a screen reader reads from an attribute are plain text. */
const prose = text.transform(phrases);
const link = z.strictObject({ label: text, href: text });

const section = z.strictObject({
  title: text,
  /* A section shows whichever of these it has, in this order. */
  paragraphs: z.array(prose).optional(),
  entries: z
    .array(z.strictObject({ title: prose, when: text, text: prose, link: link.optional() }))
    .optional(),
  rows: z.array(z.strictObject({ term: text, detail: prose })).optional(),
  note: prose.optional(),
  /* The window beside the text on wide screens. */
  window: z.strictObject({
    title: text,
    caption: prose,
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
    lead: prose,
    seeking: prose,
    buttons: z.array(link.extend({ short: text.optional() })),
    ui: z.strictObject({
      sections: text,
      language: text,
      game: text,
      play: text,
      forLaptop: text,
    }),
    sections: z.strictObject({
      about: section,
      business: section,
      tech: section,
      background: section,
      beyond: section,
      contact: section,
    }),
  }),
});

/* The wording of the game page: one YAML file per language in src/content/game/. */
const lines = z.array(prose).min(1);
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
    { lantern: z.array(prose).length(5) },
  ),
  inn: room({ keeper: byTime, book: lines, telescope: lines, shoes: lines, luggage: byTime }, {}),
  shop: room(
    { keeper: byTime, price: lines, map: lines, ledger: lines, crates: lines, floats: lines },
    { answers: z.array(z.strictObject({ label: text, reply: prose })).length(2) },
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
    mapHint: prose,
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
    opening: z.strictObject({
      ready: prose,
      shake: prose,
      arrive: prose,
      stall: prose,
      feed: prose,
    }),
    /* What the Big Guest says, by how full they are. */
    guest: z.strictObject({ hungry: lines, better: lines, happy: lines, full: lines }),
    /* What some townsfolk say first while the Big Guest is hungry. */
    about_guest: z.strictObject({
      elder: prose,
      child: prose,
      guard: prose,
      scholar: prose,
      sellers: prose,
    }),
    narrow: z.strictObject({ title: prose, body: prose }),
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
      how: prose,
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
        pickOne: prose,
        pickTwo: prose,
        pickSpare: prose,
        place: prose,
        full1: prose,
        full2: prose,
        watch: prose,
        trouble: prose,
        missed: prose,
        yawn: prose,
        /** With {n} for the lanterns earned. */
        filled: prose,
        fed: prose,
        fedAgain: prose,
      }),
      next: text,
      again: text,
      festival: text,
      replay: text,
      /** The first round's guide, one thing at a time, and the way out of it. */
      guide: z.strictObject({ line: prose, pile: prose, card: prose, spot: prose, bell: prose }),
      skip: text,
    }),
    merge: z.strictObject({
      how: prose,
      score: text,
      best: text,
      next: text,
      again: text,
      over: prose,
      earned: text,
    }),
    spark: z.strictObject({
      how: prose,
      lit: text,
      goal: text,
      best: text,
      again: text,
      result: prose,
      short: prose,
      earned: text,
    }),
    koi: z.strictObject({
      how: prose,
      banked: text,
      best: text,
      left: text,
      turtle: text,
      /** The turtle's four moods, calmest first. */
      moods: z.array(text).length(4),
      cast: text,
      bank: text,
      bucket: text,
      start: prose,
      caught: prose,
      tipped: prose,
      kept: prose,
      again: text,
      over: prose,
      missed: prose,
      earned: text,
    }),
    wish: z.strictObject({
      how: prose,
      tags: text,
      lanterns: text,
      over: prose,
      all: prose,
      goal: prose,
    }),
    startOver: text,
    startAsk: prose,
    keepGoing: text,
    parts: z.strictObject({ afternoon: text, evening: text, night: text }),
    settings: text,
    time: z.strictObject({ label: text, auto: text, day: text, night: text }),
    sound: z.strictObject({ label: text, on: text, off: text, music: text, effects: text }),
    news: z.strictObject({ evening: prose, night: prose }),
    ring: text,
    bell: z.strictObject({ day: lines, night: lines }),
    hint: text,
    hintGuest: text,
    festival: z.strictObject({
      /* The line said at each part of the show. */
      captions: z.strictObject({
        begin: prose,
        wish: prose,
        merge: prose,
        mergeSmall: prose,
        spark: prose,
        koi: prose,
        finale: prose,
      }),
      skip: text,
      title: text,
      thanks: prose,
      noSecrets: prose,
      stay: text,
      again: text,
      /* What some townsfolk say once it has come. */
      afterwards: z.strictObject({ elder: prose, child: prose, guard: prose, scholar: prose }),
    }),
    secrets: z.strictObject({ count: text, whale: prose, horse: prose, ray: prose, rocket: prose }),
    arrival: lines,
    /* Said to a visitor who tries to leave town. */
    leaving: prose,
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
      ask: prose,
      steamed: text,
      fried: text,
      afterSteamed: lines,
      afterFried: lines,
    }),
    loading: prose,
    failed: prose,
    needsScript: prose,
  }),
});

export const collections = { info, game };
