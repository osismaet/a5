import { AsyncPipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { pencil } from 'ionicons/icons';
import { switchMap } from 'rxjs';

import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { StarRatingComponent } from '../../components/star-rating/star-rating.component';
import { GameService } from '../../services/game.service';

@Component({
  selector: 'app-game-detail',
  templateUrl: './game-detail.page.html',
  styleUrls: ['./game-detail.page.scss'],
  imports: [
    AsyncPipe,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonToolbar,
    LogPlayFabComponent,
    StarRatingComponent,
  ],
})
export class GameDetailPage {
  /** The ':id' in /tabs/games/:id, bound automatically by the router. */
  readonly id = input.required<string>();

  private readonly nav = inject(NavController);
  private readonly games = inject(GameService);

  /** Re-queries if the id changes, and updates live when the game or its plays change. */
  readonly game$ = toObservable(this.id).pipe(switchMap((id) => this.games.game$(Number(id))));

  constructor() {
    addIcons({ pencil });
  }

  edit(): void {
    this.nav.navigateForward(['/game', this.id(), 'edit']);
  }
}
