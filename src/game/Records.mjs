export const RECORDS_STORAGE_KEY = 'louigee-cart-records.v1';
const MAX_TIME_SECONDS = 24 * 60 * 60;
const MAX_COMPLETED_RACES = 1_000_000;
const MAX_PLACE = 8;

function emptyRecord() {
  return { completedRaces: 0, bestRaceTime: null, bestLapTime: null, bestPlace: null };
}

export function emptyRecordBook() {
  return {
    version: 1,
    levels: {
      'grand-prix': emptyRecord(),
      sprint: emptyRecord(),
    },
  };
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validTime(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= MAX_TIME_SECONDS;
}

function validPlace(value) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_PLACE;
}

function normalizeRecord(value) {
  if (!isObject(value)) return emptyRecord();
  const races = value.completedRaces;
  return {
    completedRaces: Number.isInteger(races) && races >= 0
      ? Math.min(races, MAX_COMPLETED_RACES)
      : 0,
    bestRaceTime: validTime(value.bestRaceTime) ? value.bestRaceTime : null,
    bestLapTime: validTime(value.bestLapTime) ? value.bestLapTime : null,
    bestPlace: validPlace(value.bestPlace) ? value.bestPlace : null,
  };
}

/** Parse untrusted local storage, validating each field and ignoring old schemas. */
export function parseRecordBook(raw) {
  if (!raw) return emptyRecordBook();
  try {
    const value = JSON.parse(raw);
    if (!isObject(value) || value.version !== 1 || !isObject(value.levels)) return emptyRecordBook();
    return {
      version: 1,
      levels: {
        'grand-prix': normalizeRecord(value.levels['grand-prix']),
        sprint: normalizeRecord(value.levels.sprint),
      },
    };
  } catch {
    return emptyRecordBook();
  }
}

function browserStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Reads never throw; privacy settings and malformed data simply mean no records. */
export function loadRecordBook(storage = browserStorage()) {
  if (!storage) return emptyRecordBook();
  try {
    return parseRecordBook(storage.getItem(RECORDS_STORAGE_KEY));
  } catch {
    return emptyRecordBook();
  }
}

/** Writes are best-effort, so disabled persistence never prevents a race. */
export function saveRecordBook(book, storage = browserStorage()) {
  if (!storage) return;
  try {
    storage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(book));
  } catch {
    // Storage can be blocked or full. Keep the in-memory record for this session.
  }
}

/** Pure update: only call with a player's completed race, never a partial run. */
export function recordRaceResult(book, level, result) {
  const previous = normalizeRecord(book.levels[level]);
  if (!validTime(result.raceTimeSeconds)) {
    return { book, previous, current: previous, recorded: false, newRaceBest: false, newLapBest: false };
  }

  const newRaceBest = previous.bestRaceTime === null || result.raceTimeSeconds < previous.bestRaceTime;
  const newLapBest = validTime(result.bestLapSeconds) &&
    (previous.bestLapTime === null || result.bestLapSeconds < previous.bestLapTime);
  const current = {
    completedRaces: Math.min(previous.completedRaces + 1, MAX_COMPLETED_RACES),
    bestRaceTime: newRaceBest ? result.raceTimeSeconds : previous.bestRaceTime,
    bestLapTime: newLapBest ? result.bestLapSeconds : previous.bestLapTime,
    bestPlace: validPlace(result.place)
      ? previous.bestPlace === null ? result.place : Math.min(previous.bestPlace, result.place)
      : previous.bestPlace,
  };
  const updated = {
    version: 1,
    levels: {
      'grand-prix': level === 'grand-prix' ? current : normalizeRecord(book.levels['grand-prix']),
      sprint: level === 'sprint' ? current : normalizeRecord(book.levels.sprint),
    },
  };
  return { book: updated, previous, current, recorded: true, newRaceBest, newLapBest };
}
