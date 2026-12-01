import { GameWithStats } from '../models/models';
import { matchesCriteria } from '../services/game.service';

/** The Owned / Wishlist tabs on the Collection page. */
export type Segment = 'owned' | 'wishlist';

export type SortKey = 'name' | 'recent' | 'played' | 'rating';

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Name (A-Z)' },
  { key: 'recent', label: 'Recently added' },
  { key: 'played', label: 'Most played' },
  { key: 'rating', label: 'Highest rated' },
];

/** null means "any". Same meaning as the Home screen's picker. */
export interface GameFilters {
  players: number | null;       // game must support exactly this many players
  maxMinutes: number | null;    // game takes this long or less
  maxComplexity: number | null; // game is this complex or simpler
  favoritesOnly: boolean;
}

export const DEFAULT_FILTERS: GameFilters = {
  players: null,
  maxMinutes: null,
  maxComplexity: null,
  favoritesOnly: false,
};

export interface CollectionView {
  segment: Segment;
  query: string;
  filters: GameFilters;
  sort: SortKey;
}

/** How many filters are switched on (shown as a badge on the Filters button). */
export function countActiveFilters(f: GameFilters): number {
  return (
    (f.players !== null ? 1 : 0) +
    (f.maxMinutes !== null ? 1 : 0) +
    (f.maxComplexity !== null ? 1 : 0) +
    (f.favoritesOnly ? 1 : 0)
  );
}

const byName = (a: GameWithStats, b: GameWithStats) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

const SORTERS: Record<SortKey, (a: GameWithStats, b: GameWithStats) => number> = {
  name: byName,
  recent: (a, b) => b.dateAdded.localeCompare(a.dateAdded) || byName(a, b),
  played: (a, b) => b.timesPlayed - a.timesPlayed || byName(a, b),
  rating: (a, b) => b.rating - a.rating || byName(a, b),
};

/** Games in the current tab (Owned or Wishlist), ignoring search and filters. */
export function gamesInSegment(games: GameWithStats[], segment: Segment): GameWithStats[] {
  return games.filter((g) => g.status === segment);
}

/**
 * The list shown on the Collection page: the games in the current tab that
 * match the search text and every active filter, in the chosen order.
 */
export function applyCollectionView(games: GameWithStats[], view: CollectionView): GameWithStats[] {
  const query = view.query.trim().toLowerCase();

  return gamesInSegment(games, view.segment)
    .filter((g) => !query || g.name.toLowerCase().includes(query))
    .filter((g) => matchesCriteria(g, view.filters))
    .filter((g) => !view.filters.favoritesOnly || g.favorite)
    .sort(SORTERS[view.sort]);
}
