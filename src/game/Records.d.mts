export type RaceLevel = 'grand-prix' | 'sprint';

export interface RaceRecord {
  completedRaces: number;
  bestRaceTime: number | null;
  bestLapTime: number | null;
  bestPlace: number | null;
}

export interface RaceRecordBook {
  version: 1;
  levels: Record<RaceLevel, RaceRecord>;
}

export interface CompletedRaceResult {
  raceTimeSeconds: number;
  bestLapSeconds: number | null;
  place: number;
}

export interface RecordUpdate {
  book: RaceRecordBook;
  previous: RaceRecord;
  current: RaceRecord;
  recorded: boolean;
  newRaceBest: boolean;
  newLapBest: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const RECORDS_STORAGE_KEY: string;
export function emptyRecordBook(): RaceRecordBook;
export function parseRecordBook(raw: string | null): RaceRecordBook;
export function loadRecordBook(storage?: StorageLike | null): RaceRecordBook;
export function saveRecordBook(book: RaceRecordBook, storage?: StorageLike | null): void;
export function recordRaceResult(book: RaceRecordBook, level: RaceLevel, result: CompletedRaceResult): RecordUpdate;
