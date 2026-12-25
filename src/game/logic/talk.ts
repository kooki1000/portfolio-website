/* One conversation: lines typed out one after another, sometimes ending in a choice. */

/** Two characters appear every 28 ms, as in the design guide. */
const CHARACTERS = 2;
const EVERY = 28;

export class Talk {
  private index = 0;
  private time = 0;
  private skipped = false;
  private lines: readonly string[];
  private readonly instant: boolean;
  /** Whether the last line ends with a choice, which closes the talk instead of Next. */
  readonly asks: boolean;

  constructor(lines: readonly string[], { asks = false, instant = false } = {}) {
    this.lines = lines;
    this.asks = asks;
    this.instant = instant;
  }

  get line(): string {
    return this.lines[this.index];
  }

  /** As much of the line as has been typed. */
  get shown(): string {
    // The mark for where a line may break comes with the character after it.
    const characters = this.line.match(/\u200b?[^\u200b]/gu) ?? [];
    const typed = CHARACTERS * (1 + Math.floor(this.time / EVERY));
    return this.instant || this.skipped ? this.line : characters.slice(0, typed).join('');
  }

  get typed() {
    return this.shown === this.line;
  }

  get hasMore() {
    return this.index + 1 < this.lines.length;
  }

  /** The choice can be offered once the last line is reached. */
  get choosing() {
    return this.asks && !this.hasMore;
  }

  /** Carry on in other words, from the same line, typed as far as before. */
  reword(lines: readonly string[]) {
    if (this.typed) this.skipped = true;
    this.lines = lines;
    this.index = Math.min(this.index, lines.length - 1);
  }

  tick(milliseconds: number) {
    this.time += milliseconds;
  }

  /** Finish the line, or move to the next. Says false once the talk is over. */
  advance(): boolean {
    if (!this.typed) {
      this.skipped = true;
      return true;
    }
    if (this.hasMore) {
      this.index++;
      this.time = 0;
      this.skipped = false;
      return true;
    }
    return this.asks;
  }
}
