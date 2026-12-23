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
    loading: text,
    failed: text,
    needsScript: text,
  }),
});

export const collections = { info, game };
