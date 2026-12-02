import { PlayWithGame } from '../models/models';
import { playMinutes } from './stats';

export type LogSortKey = 'newest' | 'oldest' | 'longest';

export const LOG_SORT_OPTIONS: { key: LogSortKey; label: string }[] = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'longest', label: 'Longest first' },
];

/** null means "any". */
export interface LogFilters {
  gameId: number | null;
  player: string | null;
}

export const DEFAULT_LOG_FILTERS: LogFilters = { gameId: null, player: null };

export function countActiveLogFilters(f: LogFilters): number {
  return (f.gameId !== null ? 1 : 0) + (f.player !== null ? 1 : 0);
}

/** The plays whose date falls in this month ('YYYY-MM'). */
export function playsInMonth(plays: PlayWithGame[], monthKey: string): PlayWithGame[] {
  return plays.filter((p) => p.date.startsWith(monthKey));
}

/** Filters, then sorts. Returns a new array. */
export function applyLogsView(plays: PlayWithGame[], filters: LogFilters, sort: LogSortKey): PlayWithGame[] {
  const kept = plays.filter(
    (p) =>
      (filters.gameId === null || p.gameId === filters.gameId) &&
      (filters.player === null || p.players.includes(filters.player))
  );
  const newestFirst = (a: PlayWithGame, b: PlayWithGame) =>
    b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime);

  switch (sort) {
    case 'oldest':
      return kept.sort((a, b) => newestFirst(b, a));
    case 'longest':
      return kept.sort((a, b) => playMinutes(b) - playMinutes(a) || newestFirst(a, b));
    default:
      return kept.sort(newestFirst);
  }
}
