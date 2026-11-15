import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  RECORDS_STORAGE_KEY,
  emptyRecordBook,
  loadRecordBook,
  parseRecordBook,
  recordRaceResult,
  saveRecordBook,
} from '../src/game/Records.mjs';

describe('personal race records', () => {
  it('starts with independent empty records for each race mode', () => {
    const book = emptyRecordBook();
    assert.equal(book.levels['grand-prix'].completedRaces, 0);
    assert.equal(book.levels.sprint.completedRaces, 0);
    assert.equal(book.levels['grand-prix'].bestRaceTime, null);
  });

  it('stores a first finish and first lap as personal bests', () => {
    const update = recordRaceResult(emptyRecordBook(), 'sprint', {
      raceTimeSeconds: 72.25,
      bestLapSeconds: 72.25,
      place: 2,
    });
    assert.equal(update.recorded, true);
    assert.equal(update.newRaceBest, true);
    assert.equal(update.newLapBest, true);
    assert.equal(update.current.completedRaces, 1);
    assert.equal(update.current.bestRaceTime, 72.25);
    assert.equal(update.current.bestLapTime, 72.25);
    assert.equal(update.current.bestPlace, 2);
    assert.equal(update.book.levels['grand-prix'].completedRaces, 0);
  });

  it('keeps faster records after a slower run and updates improved categories only', () => {
    const first = recordRaceResult(emptyRecordBook(), 'grand-prix', {
      raceTimeSeconds: 210,
      bestLapSeconds: 68,
      place: 4,
    });
    const second = recordRaceResult(first.book, 'grand-prix', {
      raceTimeSeconds: 214,
      bestLapSeconds: 65.5,
      place: 1,
    });
    assert.equal(second.newRaceBest, false);
    assert.equal(second.newLapBest, true);
    assert.equal(second.current.completedRaces, 2);
    assert.equal(second.current.bestRaceTime, 210);
    assert.equal(second.current.bestLapTime, 65.5);
    assert.equal(second.current.bestPlace, 1);
  });

  it('does not allow records from Grand Prix and Sprint to overwrite each other', () => {
    const gp = recordRaceResult(emptyRecordBook(), 'grand-prix', {
      raceTimeSeconds: 210,
      bestLapSeconds: 68,
      place: 1,
    }).book;
    const sprint = recordRaceResult(gp, 'sprint', {
      raceTimeSeconds: 72,
      bestLapSeconds: 72,
      place: 3,
    }).book;
    assert.equal(sprint.levels['grand-prix'].bestRaceTime, 210);
    assert.equal(sprint.levels.sprint.bestRaceTime, 72);
  });

  it('ignores invalid or incomplete race times without incrementing totals', () => {
    for (const raceTimeSeconds of [0, -2, Infinity, NaN, 90_000]) {
      const base = emptyRecordBook();
      const update = recordRaceResult(base, 'sprint', {
        raceTimeSeconds,
        bestLapSeconds: 30,
        place: 1,
      });
      assert.equal(update.recorded, false);
      assert.equal(update.book, base);
      assert.equal(update.current.completedRaces, 0);
      assert.equal(update.newLapBest, false);
    }
  });

  it('validates untrusted persisted values field by field and rejects old versions', () => {
    const parsed = parseRecordBook(JSON.stringify({
      version: 1,
      levels: {
        'grand-prix': { completedRaces: '5', bestRaceTime: -1, bestLapTime: 61.25, bestPlace: 9 },
        sprint: { completedRaces: 3, bestRaceTime: 75, bestLapTime: null, bestPlace: 2 },
      },
    }));
    assert.deepEqual(parsed.levels['grand-prix'], {
      completedRaces: 0,
      bestRaceTime: null,
      bestLapTime: 61.25,
      bestPlace: null,
    });
    assert.equal(parsed.levels.sprint.bestRaceTime, 75);
    assert.equal(parsed.levels.sprint.bestPlace, 2);
    assert.equal(parseRecordBook('{broken').levels.sprint.completedRaces, 0);
    assert.equal(parseRecordBook('{"version":2}').levels.sprint.bestRaceTime, null);
  });

  it('loads and saves under a dedicated versioned key, while storage errors stay harmless', () => {
    const values = new Map();
    const storage = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    };
    const record = recordRaceResult(emptyRecordBook(), 'sprint', {
      raceTimeSeconds: 70,
      bestLapSeconds: 70,
      place: 1,
    }).book;
    saveRecordBook(record, storage);
    assert.equal(values.has(RECORDS_STORAGE_KEY), true);
    assert.equal(loadRecordBook(storage).levels.sprint.bestRaceTime, 70);

    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    assert.equal(loadRecordBook(blocked).levels.sprint.completedRaces, 0);
    assert.doesNotThrow(() => saveRecordBook(record, blocked));
    assert.equal(loadRecordBook(null).levels['grand-prix'].bestRaceTime, null);
  });
});
