import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { NewPlay, Play, PlayWithGame } from '../models/models';
import { sortPlaysNewestFirst } from '../utils/stats';
import { db, live$ } from './db';

/** Adds each play's game name (for list screens) and sorts newest first. */
async function withGameNames(plays: Play[]): Promise<PlayWithGame[]> {
  const ids = [...new Set(plays.map((p) => p.gameId))];
  const games = await db.games.bulkGet(ids);

  const names = new Map<number, string>();
  for (const g of games) {
    if (g?.id !== undefined) names.set(g.id, g.name);
  }

  return sortPlaysNewestFirst(plays).map((p) => ({
    ...p,
    gameName: names.get(p.gameId) ?? 'Deleted game',
  }));
}

@Injectable({ providedIn: 'root' })
export class PlayService {
  /** Every play, newest first. */
  readonly plays$: Observable<PlayWithGame[]> = live$(async () =>
    withGameNames(await db.plays.toArray())
  );

  /** Plays in one month, for the Game Logs month navigator. monthKey is 'YYYY-MM'. */
  playsForMonth$(monthKey: string): Observable<PlayWithGame[]> {
    return live$(async () =>
      withGameNames(await db.plays.where('date').startsWith(monthKey).toArray())
    );
  }

  /** Play history on a Game Detail screen. */
  playsForGame$(gameId: number): Observable<PlayWithGame[]> {
    return live$(async () =>
      withGameNames(await db.plays.where('gameId').equals(gameId).toArray())
    );
  }

  play$(id: number): Observable<Play | undefined> {
    return live$(() => db.plays.get(id));
  }

  /**
   * Every player name used in past plays, most frequent first.
   * Powers the autocomplete chips in the Log Play form.
   */
  readonly playerNames$: Observable<string[]> = live$(async () => {
    const counts = new Map<string, number>();
    await db.plays.each((p) => {
      for (const name of p.players) counts.set(name, (counts.get(name) ?? 0) + 1);
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name]) => name);
  });

  /* ---------- Writes ---------- */

  async add(play: NewPlay): Promise<number> {
    return db.plays.add(play);
  }

  async update(id: number, changes: Partial<NewPlay>): Promise<void> {
    await db.plays.update(id, changes);
  }

  /** Deletes a play and returns it so the UI can offer "Undo" via restore(). */
  async delete(id: number): Promise<Play | undefined> {
    const play = await db.plays.get(id);
    if (play) await db.plays.delete(id);
    return play;
  }

  async restore(play: Play): Promise<void> {
    await db.plays.put(play); // keeps the original id
  }
}
