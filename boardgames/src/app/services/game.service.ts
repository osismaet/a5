import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  DeletedGameSnapshot,
  Game,
  GameWithStats,
  NewGame,
  OverallStats,
} from '../models/models';
import { computeStats, playMinutes } from '../utils/stats';
import { db, live$ } from './db';

/** Inputs from the Home screen's "What to play today?" picker. All optional. */
export interface PickerCriteria {
  players?: number | null;       // game must support exactly this many players
  maxMinutes?: number | null;    // game must take this long or less
  maxComplexity?: number | null; // game must be this complex or simpler
}

export function matchesCriteria(game: Game, c: PickerCriteria): boolean {
  if (c.players && (c.players < game.minPlayers || c.players > game.maxPlayers)) return false;
  if (c.maxMinutes && game.playTime > c.maxMinutes) return false;
  if (c.maxComplexity && game.complexity > c.maxComplexity) return false;
  return true;
}

function pickRandom<T>(items: T[]): T | undefined {
  return items.length ? items[Math.floor(Math.random() * items.length)] : undefined;
}

@Injectable({ providedIn: 'root' })
export class GameService {
  /** Every game with its computed stats, newest added first. Live-updating. */
  readonly games$: Observable<GameWithStats[]> = live$(async () => {
    const [games, plays] = await Promise.all([db.games.toArray(), db.plays.toArray()]);

    const playsByGame = new Map<number, typeof plays>();
    for (const play of plays) {
      const list = playsByGame.get(play.gameId) ?? [];
      list.push(play);
      playsByGame.set(play.gameId, list);
    }

    return games
      .map((g) => ({ ...g, ...computeStats(playsByGame.get(g.id!) ?? []) }))
      .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
  });

  /** One game with stats, or undefined if it doesn't exist (e.g. just deleted). */
  game$(id: number): Observable<GameWithStats | undefined> {
    return live$(async () => {
      const game = await db.games.get(id);
      if (!game) return undefined;
      const plays = await db.plays.where('gameId').equals(id).toArray();
      return { ...game, ...computeStats(plays) };
    });
  }

  /** Owned games for the Home screen's "Recent games": most recently played first. */
  recentGames$(limit = 4): Observable<GameWithStats[]> {
    return this.games$.pipe(
      map((games) =>
        games
          .filter((g) => g.status === 'owned')
          .sort((a, b) => {
            // played games by last played date, then never-played by date added
            if (a.lastPlayed && b.lastPlayed) return b.lastPlayed.localeCompare(a.lastPlayed);
            if (a.lastPlayed) return -1;
            if (b.lastPlayed) return 1;
            return b.dateAdded.localeCompare(a.dateAdded);
          })
          .slice(0, limit)
      )
    );
  }

  /** Stats tab: games ranked by number of plays. */
  mostPlayed$(limit = 5): Observable<GameWithStats[]> {
    return this.games$.pipe(
      map((games) =>
        games
          .filter((g) => g.timesPlayed > 0)
          .sort((a, b) => b.timesPlayed - a.timesPlayed || b.totalMinutes - a.totalMinutes)
          .slice(0, limit)
      )
    );
  }

  /** Stats tab: the three summary tiles. */
  readonly overallStats$: Observable<OverallStats> = live$(async () => {
    const [gamesOwned, plays] = await Promise.all([
      db.games.where('status').equals('owned').count(),
      db.plays.toArray(),
    ]);
    return {
      gamesOwned,
      totalPlays: plays.length,
      totalMinutes: plays.reduce((sum, p) => sum + playMinutes(p), 0),
    };
  });

  /* ---------- Writes ---------- */

  async add(newGame: NewGame): Promise<number> {
    return db.games.add({ ...newGame, dateAdded: new Date().toISOString() });
  }

  async update(id: number, changes: Partial<NewGame>): Promise<void> {
    await db.games.update(id, changes);
  }

  async toggleFavorite(game: Game): Promise<void> {
    await db.games.update(game.id!, { favorite: !game.favorite });
  }

  /**
   * Deletes a game AND its plays. Returns a snapshot so the UI can offer
   * "Undo" in a toast by passing it to restore().
   */
  async delete(id: number): Promise<DeletedGameSnapshot | undefined> {
    return db.transaction('rw', db.games, db.plays, async () => {
      const game = await db.games.get(id);
      if (!game) return undefined;
      const plays = await db.plays.where('gameId').equals(id).toArray();
      await db.plays.where('gameId').equals(id).delete();
      await db.games.delete(id);
      return { game, plays };
    });
  }

  async restore(snapshot: DeletedGameSnapshot): Promise<void> {
    await db.transaction('rw', db.games, db.plays, async () => {
      await db.games.put(snapshot.game); // keeps the original id
      await db.plays.bulkPut(snapshot.plays);
    });
  }

  /* ---------- Home screen picker ---------- */

  /** All owned games that fit the criteria. */
  async findMatches(criteria: PickerCriteria): Promise<Game[]> {
    return db.games
      .where('status')
      .equals('owned')
      .filter((g) => matchesCriteria(g, criteria))
      .toArray();
  }

  /**
   * "Find Game": a random game that fits. Pass excludeId (the game currently
   * shown) so pressing the button again suggests something different.
   */
  async findGame(criteria: PickerCriteria, excludeId?: number): Promise<Game | undefined> {
    const matches = await this.findMatches(criteria);
    return pickRandom(matches.length > 1 ? matches.filter((g) => g.id !== excludeId) : matches);
  }

  /** "Random Game": any owned game, ignoring the criteria. */
  async randomGame(excludeId?: number): Promise<Game | undefined> {
    return this.findGame({}, excludeId);
  }
}
