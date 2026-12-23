import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/* The wording of the information page: one YAML file per language in src/content/info/.
   A misspelled or missing key fails the build. */

const text = z.string().min(1);
const link = z.strictObject({ label: text, href: text });

const section = z.strictObject({
  title: text,
  /* A section shows whichever of these it has, in this order. */
  paragraphs: z.array(text).optional(),
  entries: z
    .array(z.strictObject({ title: text, when: text, text, link: link.optional() }))
    .optional(),
  rows: z.array(z.strictObject({ term: text, detail: text })).optional(),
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
    seeking: text,
    buttons: z.array(link.extend({ short: text.optional() })),
    ui: z.strictObject({
      sections: text,
      language: text,
      gameSoon: text,
      play: text,
      comingSoon: text,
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
const lines = z.array(text).min(1);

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
    games: z.strictObject({ merge: text, spark: text, koi: text, wish: text }),
    narrow: z.strictObject({ title: text, body: text }),
    talk: text,
    check: text,
    next: text,
    choose: text,
    stamps: text,
    play: text,
    notNow: text,
    back: text,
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
    news: z.strictObject({ evening: text, night: text }),
    ring: text,
    bell: z.strictObject({ day: lines, night: lines }),
    hint: text,
    festival: z.strictObject({
      /* The line said at each part of the show. */
      captions: z.strictObject({
        begin: text,
        wish: text,
        merge: text,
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
    /* Every person and thing needs its lines, so a missing one fails the build. */
    lines: z.strictObject({
      temple: lines,
      inn: lines,
      shop: lines,
      tea: lines,
      sign: lines,
      well: lines,
      napcat: lines,
      cats: lines,
      lantern: lines,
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
