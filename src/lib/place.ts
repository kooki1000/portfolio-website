/* Where the reader of the information page is, so that switching language keeps them there. The
   page is cut into stretches: the head, then each section from where a menu link to it lands to
   where the next one does. The words run longer in one language than the other, so a place is kept
   as a stretch and how far through it the reader is, not as a scroll position. */
import { LANDING } from './walk.ts';

/** The key the place is kept under, for the next page to take up. */
export const PLACE_KEY = 'reading-place';

/** How near the end of the page still counts as being at it. */
const AT_END = 2;

/** `end` is the foot of the page, which the reader stays at. */
export type Place = 'end' | { stretch: number; share: number };

/** The scroll positions where the stretches begin and end, from the sections' tops on the page. */
export function stretchEdges(sectionTops: number[], pageHeight: number): number[] {
  return [...sectionTops, pageHeight].reduce(
    (edges, top) => [...edges, Math.max(edges[edges.length - 1], top - LANDING)],
    [0],
  );
}

export function placeAt(scroll: number, edges: number[], maxScroll: number): Place {
  if (scroll <= 0) return { stretch: 0, share: 0 };
  if (scroll >= maxScroll - AT_END) return 'end';
  let stretch = 0;
  while (stretch + 2 < edges.length && edges[stretch + 1] <= scroll) stretch++;
  const length = edges[stretch + 1] - edges[stretch];
  return { stretch, share: length ? (scroll - edges[stretch]) / length : 0 };
}

/** The scroll position of a place on a page laid out with these edges. */
export function scrollFor(place: Place, edges: number[], maxScroll: number): number {
  if (place === 'end') return maxScroll;
  const { stretch, share } = place;
  const scroll = edges[stretch] + share * (edges[stretch + 1] - edges[stretch]);
  return Math.max(0, Math.min(Math.round(scroll), maxScroll));
}
