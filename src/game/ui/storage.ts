/* Keeps the visit in the browser. Private windows may refuse, and then nothing is kept. */
import { readSave, writeSave, type Saved } from '../logic/save.ts';

const KEY = 'lantern-town';
/** Sound is a setting of the device, not part of the visit, so starting over leaves it be. */
const SOUND = 'lantern-town-sound';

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

/** Whether sound is on, as it is until it is switched off. */
export function loadSound(): boolean {
  try {
    return localStorage.getItem(SOUND) !== 'off';
  } catch {
    return true;
  }
}

export function keepSound(on: boolean) {
  try {
    localStorage.setItem(SOUND, on ? 'on' : 'off');
  } catch {
    // The choice holds for this visit only.
  }
}
