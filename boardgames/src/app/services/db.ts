import Dexie, { Table, liveQuery } from 'dexie';
import { from, Observable } from 'rxjs';
import { Game, Play } from '../models/models';

/**
 * The app's IndexedDB database (via Dexie).
 *
 * Two object stores:
 *  - games: one row per game
 *  - plays: one row per logged play, linked to a game by gameId
 *
 * Only fields we search/sort by are listed as indexes. '++id' means an
 * auto-incrementing primary key. Booleans (like `favorite`) can't be indexed.
 */
export class BoardGameDB extends Dexie {
  games!: Table<Game, number>;
  plays!: Table<Play, number>;

  constructor() {
    super('boardgames-db');
    this.version(1).stores({
      games: '++id, name, status, dateAdded',
      plays: '++id, gameId, date',
    });
  }
}

export const db = new BoardGameDB();

/**
 * Wraps a Dexie query as an RxJS Observable that re-emits whenever the data
 * it read changes. Use it with Angular's `async` pipe so screens update
 * automatically after any add, edit or delete.
 */
export function live$<T>(query: () => T | Promise<T>): Observable<T> {
  return from(liveQuery(query));
}
