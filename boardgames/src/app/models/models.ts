export type GameStatus = 'owned' | 'wishlist';

export interface Game {
  id?: number;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  playTime: number;      // minutes
  complexity: number;    // 1-5
  status: GameStatus;
  rating: number;        // 0 = not rated, otherwise 1-5
  notes: string;
  favorite: boolean;
  dateAdded: string;     // ISO timestamp
}

/** What a form hands to GameService.add() */
export type NewGame = Omit<Game, 'id' | 'dateAdded'>;

export interface Play {
  id?: number;
  gameId: number;        // links to Game.id
  date: string;          // 'YYYY-MM-DD' (local date)
  startTime: string;     // 'HH:mm' (24h)
  endTime: string;       // 'HH:mm' (24h)
  players: string[];
  winners: string[];     // must be a subset of players
  notes: string;
}

export type NewPlay = Omit<Play, 'id'>;

/** A play plus its game's name, for list screens */
export interface PlayWithGame extends Play {
  gameName: string;
}

/** Numbers computed from a game's plays (never stored) */
export interface GameStats {
  timesPlayed: number;
  totalMinutes: number;
  lastPlayed: string | null;  // 'YYYY-MM-DD'
  lastWinner: string | null;  // winners of the latest play, comma separated
  mostWins: string | null;    // player(s) with the most wins, comma separated
}

export type GameWithStats = Game & GameStats;

export interface OverallStats {
  gamesOwned: number;
  totalPlays: number;
  totalMinutes: number;
}

/** Everything needed to undo deleting a game */
export interface DeletedGameSnapshot {
  game: Game;
  plays: Play[];
}
