import { Component, inject, input } from '@angular/core';
import { IonButton, IonIcon, NavController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';

/**
 * The floating "Log play" button shown on every tab.
 * Use it as a direct child of <ion-content>:  <app-log-play-fab slot="fixed" />
 */
@Component({
  selector: 'app-log-play-fab',
  templateUrl: './log-play-fab.component.html',
  styleUrls: ['./log-play-fab.component.scss'],
  imports: [IonButton, IonIcon],
})
export class LogPlayFabComponent {
  /** When set, the Log Play form opens with this game preselected. */
  readonly gameId = input<number>();

  private readonly nav = inject(NavController);

  constructor() {
    addIcons({ add });
  }

  open(): void {
    const id = this.gameId();
    this.nav.navigateForward('/log-play', { queryParams: id ? { gameId: id } : {} });
  }
}
