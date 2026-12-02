import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { IonButton, IonContent, IonHeader, IonToolbar, NavController } from '@ionic/angular';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { GameCardComponent } from '../../components/game-card/game-card.component';
import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { GameService, matchesCriteria, PickerCriteria } from '../../services/game.service';

/** What the picker shows under the buttons. */
type Outcome =
  | { kind: 'none' }                    // nothing asked yet
  | { kind: 'found'; gameId: number }   // "Game found!"
  | { kind: 'noMatch' };                // asked, but nothing fits

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [EmptyStateComponent, GameCardComponent, IonButton, IonContent, IonHeader, IonToolbar, LogPlayFabComponent],
})
export class HomePage {
  private readonly games = inject(GameService);
  private readonly nav = inject(NavController);

  /** Options shown as chips. */
  readonly playerOptions = [1, 2, 3, 4, 5, 6, 7, 8];
  readonly timeOptions = [
    { value: 30, label: '30 min' },
    { value: 60, label: '1 hr' },
    { value: 90, label: '1.5 hr' },
    { value: 120, label: '2 hr' },
  ];
  readonly complexityOptions = [1, 2, 3, 4, 5];

  /** What the user has chosen. null = any. */
  readonly players = signal<number | null>(null);
  readonly maxMinutes = signal<number | null>(null);
  readonly maxComplexity = signal<number | null>(null);

  readonly outcome = signal<Outcome>({ kind: 'none' });
  readonly busy = signal(false);

  /** undefined until the database has answered */
  private readonly allGames = toSignal(this.games.games$);
  readonly recent = toSignal(this.games.recentGames$(4), { initialValue: [] });

  readonly ownedCount = computed(() => (this.allGames() ?? []).filter((g) => g.status === 'owned').length);
  readonly ready = computed(() => this.allGames() !== undefined);

  private readonly criteria = computed<PickerCriteria>(() => ({
    players: this.players(),
    maxMinutes: this.maxMinutes(),
    maxComplexity: this.maxComplexity(),
  }));

  readonly hasCriteria = computed(
    () => this.players() !== null || this.maxMinutes() !== null || this.maxComplexity() !== null
  );

  /** Live count shown under the chips, so you know what to expect before pressing Find. */
  readonly matchCount = computed(
    () => (this.allGames() ?? []).filter((g) => g.status === 'owned' && matchesCriteria(g, this.criteria())).length
  );

  /** The suggested game, with its stats (kept live from the database). */
  readonly found = computed(() => {
    const o = this.outcome();
    return o.kind === 'found' ? (this.allGames() ?? []).find((g) => g.id === o.gameId) : undefined;
  });

  /* ---------- Choosing ---------- */
  setPlayers(n: number | null): void { this.players.set(n); this.outcome.set({ kind: 'none' }); }
  setTime(n: number | null): void { this.maxMinutes.set(n); this.outcome.set({ kind: 'none' }); }
  setComplexity(n: number | null): void { this.maxComplexity.set(n); this.outcome.set({ kind: 'none' }); }

  /* ---------- Actions ---------- */

  /** "Find game": a random game that fits the chips. Pressing again suggests a different one. */
  async find(): Promise<void> {
    await this.pick(() => this.games.findGame(this.criteria(), this.currentId()));
  }

  /** "Random game": any owned game, ignoring the chips. */
  async random(): Promise<void> {
    await this.pick(() => this.games.randomGame(this.currentId()));
  }

  reset(): void {
    this.players.set(null);
    this.maxMinutes.set(null);
    this.maxComplexity.set(null);
    this.outcome.set({ kind: 'none' });
  }

  logPlay(gameId: number): void {
    this.nav.navigateForward('/log-play', { queryParams: { gameId } });
  }

  addGame(): void {
    this.nav.navigateForward('/game/new');
  }

  private currentId(): number | undefined {
    const o = this.outcome();
    return o.kind === 'found' ? o.gameId : undefined;
  }

  private async pick(search: () => Promise<{ id?: number } | undefined>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const game = await search();
      this.outcome.set(game?.id !== undefined ? { kind: 'found', gameId: game.id } : { kind: 'noMatch' });
    } finally {
      this.busy.set(false);
    }
  }
}
