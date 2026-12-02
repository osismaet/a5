import { AsyncPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonToolbar,
  NavController,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { heart, heartOutline, pencil, trashOutline } from 'ionicons/icons';
import { switchMap } from 'rxjs';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { PlayCardComponent } from '../../components/play-card/play-card.component';
import { StarRatingComponent } from '../../components/star-rating/star-rating.component';
import { StatTileComponent } from '../../components/stat-tile/stat-tile.component';
import { GameWithStats } from '../../models/models';
import { GameService } from '../../services/game.service';
import { PlayService } from '../../services/play.service';
import { formatDate, formatDuration } from '../../utils/date-utils';
import { closePage } from '../../utils/navigation';

@Component({
  selector: 'app-game-detail',
  templateUrl: './game-detail.page.html',
  styleUrls: ['./game-detail.page.scss'],
  imports: [
    AsyncPipe,
    EmptyStateComponent,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonToolbar,
    LogPlayFabComponent,
    PlayCardComponent,
    StarRatingComponent,
    StatTileComponent,
  ],
})
export class GameDetailPage {
  /** The ':id' in /tabs/games/:id, bound automatically by the router. */
  readonly id = input.required<string>();

  private readonly nav = inject(NavController);
  private readonly games = inject(GameService);
  private readonly plays = inject(PlayService);
  private readonly alerts = inject(AlertController);
  private readonly toasts = inject(ToastController);

  /**
   * null = still loading, undefined = no such game (deleted, or a bad link),
   * otherwise the game with its computed stats. Updates live.
   */
  readonly game = toSignal<GameWithStats | undefined | null>(
    toObservable(this.id).pipe(switchMap((id) => this.games.game$(Number(id)))),
    { initialValue: null }
  );

  /** This game's play history, newest first. */
  readonly plays$ = toObservable(this.id).pipe(
    switchMap((id) => this.plays.playsForGame$(Number(id)))
  );

  readonly totalTime = computed(() => formatDuration(this.game()?.totalMinutes ?? 0));
  readonly lastPlayedLabel = computed(() => {
    const date = this.game()?.lastPlayed;
    return date ? formatDate(date) : '';
  });

  private deleting = false;

  constructor() {
    addIcons({ heart, heartOutline, pencil, trashOutline });
  }

  edit(): void {
    this.nav.navigateForward(['/game', this.id(), 'edit']);
  }

  goBack(): void {
    closePage(this.nav, '/tabs/games');
  }

  toggleFavorite(game: GameWithStats): void {
    void this.games.toggleFavorite(game);
  }

  /** Tapping the stars saves straight away: no Save button needed. */
  setRating(game: GameWithStats, rating: number): void {
    void this.games.update(game.id!, { rating });
  }

  /** A wishlist game you just bought. */
  moveToOwned(game: GameWithStats): void {
    void this.games.update(game.id!, { status: 'owned' });
    void this.showToast(`${game.name} moved to your collection`);
  }

  async confirmDelete(game: GameWithStats): Promise<void> {
    const n = game.timesPlayed;
    const alert = await this.alerts.create({
      header: `Delete ${game.name}?`,
      message:
        n > 0
          ? `This also deletes its ${n} logged ${n === 1 ? 'play' : 'plays'}.`
          : 'This game will be removed from your collection.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive', handler: () => void this.remove(game) },
      ],
    });
    await alert.present();
  }

  private async remove(game: GameWithStats): Promise<void> {
    if (this.deleting) return;
    this.deleting = true;
    const snapshot = await this.games.delete(game.id!);
    this.goBack();
    if (!snapshot) return;

    const toast = await this.toasts.create({
      message: `${game.name} deleted`,
      duration: 6000,
      position: 'bottom',
      positionAnchor: document.querySelector<HTMLElement>('ion-tab-bar') ?? undefined,
      buttons: [{ text: 'Undo', handler: () => void this.games.restore(snapshot) }],
    });
    await toast.present();
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 2200, position: 'top' });
    await toast.present();
  }
}
