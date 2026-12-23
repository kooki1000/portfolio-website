/* Keeps the visit in the browser. Private windows may refuse, and then nothing is kept. */
import { readSave, writeSave, type Saved } from '../logic/save.ts';
import { readLevel, type Levels, type Volume } from '../logic/volume.ts';

const KEY = 'lantern-town';
/** Kept apart from the visit, which begins only once the welcome is over. */
const OPENED = 'lantern-town-opened';
/** Sound is a setting of the device, not part of the visit, so starting over leaves it be. */
const SOUND = 'lantern-town-sound';
const LEVELS: Record<Volume, string> = {
  music: 'lantern-town-music',
  effects: 'lantern-town-effects',
};

export function loadVisit(): Saved | null {
  try {
    return readSave(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Whether the opening has been watched or skipped. */
export function loadOpened(): boolean {
  try {
    return localStorage.getItem(OPENED) === 'yes';
  } catch {
    return false;
  }
}

export function keepOpened() {
  try {
    localStorage.setItem(OPENED, 'yes');
  } catch {
    // It will be shown again next time.
  }
}

export function forgetVisit() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OPENED);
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

/** How high each is turned. */
export function loadLevels(): Levels {
  const load = (kind: Volume) => {
    try {
      return readLevel(localStorage.getItem(LEVELS[kind]));
    } catch {
      return readLevel(null);
    }
  };
  return { music: load('music'), effects: load('effects') };
}

export function keepLevel(kind: Volume, level: number) {
  try {
    localStorage.setItem(LEVELS[kind], String(level));
  } catch {
    // The choice holds for this visit only.
  }
}
