/** The sections of the information page, in page order. */
export const SECTION_IDS = [
  'about',
  'experience',
  'business',
  'activities',
  'tech',
  'afs',
  'background',
  'beyond',
  'contact',
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

/** The sections listed in the short menu on narrow screens. */
export const QUICK_NAV_IDS: readonly SectionId[] = ['about', 'experience', 'tech', 'contact'];

export const LANGS = ['en', 'ja'] as const;

export type Lang = (typeof LANGS)[number];

export const LANG_PATHS: Record<Lang, string> = { en: '/', ja: '/ja/' };

export const GAME_PATHS: Record<Lang, string> = { en: '/game/', ja: '/ja/game/' };

export const LANG_LABELS: Record<Lang, string> = { en: 'EN', ja: '日本語' };
