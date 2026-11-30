import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { GameService } from '../../services/game.service';

@Component({
  selector: 'app-collection',
  templateUrl: './collection.page.html',
  styleUrls: ['./collection.page.scss'],
  imports: [
    AsyncPipe,
    IonButton,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonToolbar,
    LogPlayFabComponent,
  ],
})
export class CollectionPage {
  private readonly nav = inject(NavController);

  /** temp list for testing purposes */
  readonly games$ = inject(GameService).games$;

  openGame(id: number): void {
    this.nav.navigateForward(['/tabs/games', id]);
  }

  addGame(): void {
    this.nav.navigateForward('/game/new');
  }
}
