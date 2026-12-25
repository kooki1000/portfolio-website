/* Changes the game's language where it is, so that the music, a round of a game, a room and the
   opening all carry on. The other language's page is fetched and its words are taken over: what is
   marked data-t takes its contents, what is marked data-t-attr takes the attributes named there, and
   the blocks of words for the script take the new ones. The toggle stays a pair of ordinary links,
   for a new tab and for when the change cannot be made here. */

/** What in the page's head is written in one language or names its address. */
const HEAD =
  'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"]';

/** What matches, outside what is only for a browser without scripts. */
const marked = (scope: Element, selector: string) =>
  [...scope.querySelectorAll<HTMLElement>(selector)].filter((found) => !found.closest('noscript'));

/** Take the words of the same page in another language. Nothing changes if the two differ. */
function takeWords(root: HTMLElement, next: Document) {
  const other = next.querySelector<HTMLElement>('[data-game]')!;
  const pairs = (selector: string) => {
    const there = marked(other, selector);
    const here = marked(root, selector);
    if (here.length !== there.length || here.some((e, i) => e.tagName !== there[i].tagName)) {
      throw new Error(`The two pages differ in ${selector}`);
    }
    return here.map((element, i) => [element, there[i]] as const);
  };
  // All are matched before any is changed.
  const contents = pairs('[data-t]');
  const attributes = pairs('[data-t-attr]');
  const data = pairs('script[type="application/json"]');

  for (const [here, there] of contents) {
    here.replaceChildren(...[...there.childNodes].map((node) => document.importNode(node, true)));
  }
  for (const [here, there] of attributes) {
    for (const name of here.dataset.tAttr!.split(' ')) {
      const value = there.getAttribute(name);
      if (value === null) here.removeAttribute(name);
      else here.setAttribute(name, value);
    }
  }
  for (const [here, there] of data) here.textContent = there.textContent;

  document.documentElement.lang = next.documentElement.lang;
  document.title = next.title;
  for (const old of document.head.querySelectorAll(HEAD)) old.remove();
  for (const meta of next.head.querySelectorAll(HEAD)) {
    document.head.append(document.importNode(meta, true));
  }
}

export function createLanguageSwitch(
  root: HTMLElement,
  options: {
    /** Whether the change can be made here. If not, the link is followed. */
    ready(): boolean;
    /** The words are new: say again what the script has written. */
    changed(): void;
  },
) {
  const links = () => marked(root, 'a[data-lang-link]') as HTMLAnchorElement[];
  /** Counts the changes asked for, so that only the last is made. */
  let asked = 0;

  /** `fromHistory` when the address has changed already, by going back or forward. */
  async function change(link: HTMLAnchorElement, fromHistory: boolean) {
    const turn = ++asked;
    const { href, lang } = link;
    try {
      const response = await fetch(href);
      if (!response.ok) throw new Error(`${href} answered ${response.status}`);
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (turn !== asked) return;
      const from = document.documentElement.lang;
      takeWords(root, next);
      for (const each of links()) {
        if (each.lang === lang) each.setAttribute('aria-current', 'true');
        else each.removeAttribute('aria-current');
      }
      if (!fromHistory) {
        try {
          // So that going back returns to the language that was left.
          history.replaceState({ lang: from }, '');
          history.pushState({ lang }, '', href);
        } catch {
          // Some viewers do not let a page change its address.
        }
      }
      options.changed();
    } catch (error) {
      console.warn(error);
      if (turn !== asked) return;
      if (fromHistory) location.reload();
      else location.assign(href);
    }
  }

  root.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-lang-link]');
    if (!link || !options.ready()) return;
    // A new tab or window opens as with any link.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Outside a menu nothing is left focused, so that the next Enter goes to the town.
    if (!link.closest('dialog')) link.blur();
    if (link.lang !== document.documentElement.lang) void change(link, false);
    else asked++;
  });

  addEventListener('popstate', (event) => {
    if (!options.ready()) return;
    const lang =
      (event.state as { lang?: string } | null)?.lang ??
      links().find((link) => new URL(link.href).pathname === location.pathname)?.lang;
    const link = links().find((each) => each.lang === lang);
    if (link && lang !== document.documentElement.lang) void change(link, true);
    else asked++;
  });
}
