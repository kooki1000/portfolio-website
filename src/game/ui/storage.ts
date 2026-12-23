/* Keeps the visit in the browser. Private windows may refuse, and then nothing is kept. */
import { readSave, writeSave, type Saved } from '../logic/save.ts';

const KEY = 'lantern-town';

export function loadVisit(): Saved | null {
  try {
    return readSave(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function forgetVisit() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept, so there is nothing to forget.
  }
}

export function keepVisit(visit: Saved) {
  try {
    localStorage.setItem(KEY, writeSave(visit));
  } catch {
    // The visitor can still play; the town just forgets them.
  }
}
