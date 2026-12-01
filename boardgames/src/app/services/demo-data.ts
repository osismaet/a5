import { NewGame, NewPlay } from '../models/models';
import { daysAgoISO } from '../utils/date-utils';
import { db } from './db';

/**
 * Demo data so you can see the app with content (and for your demo video).
 * The app starts EMPTY so you can show the empty states; load this on demand.
 *
 * Expose these in the browser console by adding this to the constructor of
 * app.component.ts (see the notes in the chat):
 *
 *   (window as any).seedDemoData = seedDemoData;
 *   (window as any).clearAllData = clearAllData;
 *
 * Then run `await seedDemoData()` in the dev tools console.
 */

const PEOPLE = ['Mom', 'Grandma', 'Alyssa', 'Lauren'];

const GAMES: NewGame[] = [
  { name: 'Five Crowns', minPlayers: 1, maxPlayers: 7, playTime: 45, complexity: 2, status: 'owned', rating: 4, favorite: true,
    notes: 'Love this game! A staple in my family, even our grandparents love it.' },
  { name: 'Mille Bornes', minPlayers: 2, maxPlayers: 6, playTime: 25, complexity: 3, status: 'owned', rating: 4, favorite: false,
    notes: 'Quick card game, great with teams.' },
  { name: 'Ticket to Ride: Europe', minPlayers: 2, maxPlayers: 5, playTime: 60, complexity: 4, status: 'owned', rating: 5, favorite: false, notes: '' },
  { name: 'One Night Werewolf', minPlayers: 3, maxPlayers: 10, playTime: 10, complexity: 1, status: 'wishlist', rating: 0, favorite: false,
    notes: 'Friend recommended it!' },
];

/** [game name, number of plays, typical minutes] */
const PLAY_PLAN: [string, number, number][] = [
  ['Five Crowns', 12, 45],
  ['Mille Bornes', 6, 30],
  ['Ticket to Ride: Europe', 3, 95],
];

/** Small deterministic random generator so the demo data is the same every time. */
function makeRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export async function seedDemoData(): Promise<void> {
  await clearAllData();

  const ids = new Map<string, number>();
  const now = Date.now();
  for (const [i, game] of GAMES.entries()) {
    // stagger dateAdded so "recently added" ordering is stable
    const dateAdded = new Date(now - (GAMES.length - i) * 60_000).toISOString();
    ids.set(game.name, await db.games.add({ ...game, dateAdded }));
  }

  const rand = makeRandom(42);
  const plays: NewPlay[] = [];

  for (const [name, count, typicalMinutes] of PLAY_PLAN) {
    const gameId = ids.get(name)!;
    for (let i = 0; i < count; i++) {
      const playerCount = Math.min(2 + Math.floor(rand() * 3), PEOPLE.length);
      const players = [...PEOPLE].sort(() => rand() - 0.5).slice(0, playerCount);
      const winner = players[Math.floor(rand() * players.length)];

      const startMinutes = 13 * 60 + Math.floor(rand() * 6 * 60); // between 1 PM and 7 PM
      const duration = Math.max(15, typicalMinutes + Math.floor((rand() - 0.5) * 20));
      const end = startMinutes + duration;

      plays.push({
        gameId,
        date: daysAgoISO(2 + i * 3 + Math.floor(rand() * 3)),
        startTime: `${pad(Math.floor(startMinutes / 60))}:${pad(startMinutes % 60)}`,
        endTime: `${pad(Math.floor(end / 60) % 24)}:${pad(end % 60)}`,
        players,
        winners: [winner],
        notes: i === 0 ? `${winner} won by 20 points!` : '',
      });
    }
  }

  await db.plays.bulkAdd(plays);
}

/** Deletes every game and play. */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.games, db.plays, async () => {
    await db.plays.clear();
    await db.games.clear();
  });
}
