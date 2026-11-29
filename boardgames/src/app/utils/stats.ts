import { GameStats, Play } from '../models/models';
import { minutesBetween } from './date-utils';

/** Newest play first (by date, then start time). Returns a new array. */
export function sortPlaysNewestFirst<T extends Play>(plays: T[]): T[] {
  return [...plays].sort(
    (a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime)
  );
}

export function playMinutes(play: Play): number {
  return minutesBetween(play.startTime, play.endTime);
}

/**
 * Everything shown in a game's "Stats" section, computed from its plays.
 * Nothing here is stored, so it can never get out of sync with the logs.
 */
export function computeStats(plays: Play[]): GameStats {
  if (plays.length === 0) {
    return { timesPlayed: 0, totalMinutes: 0, lastPlayed: null, lastWinner: null, mostWins: null };
  }

  const newestFirst = sortPlaysNewestFirst(plays);
  const latest = newestFirst[0];

  const wins = new Map<string, number>();
  for (const play of plays) {
    for (const winner of play.winners) {
      wins.set(winner, (wins.get(winner) ?? 0) + 1);
    }
  }
  const mostWinsCount = Math.max(0, ...wins.values());
  const topWinners = [...wins.entries()]
    .filter(([, count]) => count === mostWinsCount)
    .map(([name]) => name)
    .sort();

  return {
    timesPlayed: plays.length,
    totalMinutes: plays.reduce((sum, p) => sum + playMinutes(p), 0),
    lastPlayed: latest.date,
    lastWinner: latest.winners.length ? latest.winners.join(', ') : null,
    mostWins: topWinners.length ? topWinners.join(', ') : null,
  };
}
