/* The marks that phrases.ts leaves in Japanese text, and how text with marks is shown. */

/** A mark that takes no room and lets the line break there. */
export const BREAK = '\u200b';

/** The text without its marks, for a screen reader or a page's title. */
export const plain = (text: string) => text.replaceAll(BREAK, '');

/** With punctuation before its last character, as in 「釣る」を or くせに！」. Safari would break there,
    whatever the styles say, so such a phrase goes in an element of its own. */
const splits = (phrase: string) => /\p{P}./su.test(phrase);

/** The class of that element. */
const WHOLE = 'whole';

/** Show a line, with its marks. Its textContent is the line as it was given. */
export function setLine(element: Element, line: string) {
  if (element.textContent === line) return;
  element.replaceChildren(
    ...line.split(/(?<=\u200b)/).map((phrase) => {
      if (!line.includes(BREAK) || !splits(plain(phrase))) return phrase;
      const whole = document.createElement('span');
      whole.className = WHOLE;
      whole.textContent = plain(phrase);
      const rest = document.createDocumentFragment();
      rest.append(whole, phrase.endsWith(BREAK) ? BREAK : '');
      return rest;
    }),
  );
}

/** A finished page with <wbr> for the marks in its text, so that copied text holds none. Attributes
    lose theirs, except the data the game's script reads. */
export function showMarks(html: string): string {
  return html
    .split(/(<(?:script|style)\b.*?<\/(?:script|style)>|<title>.*?<\/title>|<[^>]*>)/s)
    .map((piece, i) => {
      if (!piece.includes(BREAK)) return piece;
      if (i % 2) {
        if (/^<(script|style)/.test(piece)) return piece;
        if (piece.startsWith('<title>')) return plain(piece);
        return piece.replace(/( data-[\w-]+="[^"]*")|\u200b/g, (_, data?: string) => data ?? '');
      }
      const [, before, line, after] = piece.match(/^(\s*)(.*?)(\s*)$/s)!;
      const phrases = line.split(BREAK).map((phrase) =>
        // A name in English may still break at its spaces.
        phrase
          .split(/( )/)
          .map((word) => (splits(word) ? `<span class="${WHOLE}">${word}</span>` : word))
          .join(''),
      );
      // One element round it all, or the pieces would come apart as items of a flex box.
      return `${before}<span>${phrases.join('<wbr>')}</span>${after}`;
    })
    .join('');
}
