import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, IonToolbar, NavController } from '@ionic/angular';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { GameCardComponent } from '../../components/game-card/game-card.component';
import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { GameService } from '../../services/game.service';

@Component({
  selector: 'app-collection',
  templateUrl: './collection.page.html',
  styleUrls: ['./collection.page.scss'],
  imports: [
    AsyncPipe,
    EmptyStateComponent,
    GameCardComponent,
    IonButton,
    IonContent,
    IonHeader,
    IonToolbar,
    LogPlayFabComponent,
  ],
})
export class CollectionPage {
  private readonly nav = inject(NavController);

  readonly games$ = inject(GameService).games$;

  addGame(): void {
    this.nav.navigateForward('/game/new');
  }
}
