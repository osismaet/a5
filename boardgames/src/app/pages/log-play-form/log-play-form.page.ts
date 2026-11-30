import { Component, computed, inject, input } from '@angular/core';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonToolbar, NavController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { close } from 'ionicons/icons';

import { closePage } from '../../utils/navigation';

/** One page for both routes: /log-play (new play) and /log-play/:id/edit (edit a play). */
@Component({
  selector: 'app-log-play-form',
  templateUrl: './log-play-form.page.html',
  styleUrls: ['./log-play-form.page.scss'],
  imports: [IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonToolbar],
})
export class LogPlayFormPage {
  /** Only set on /log-play/:id/edit. */
  readonly id = input<string>();

  /** From the query string, /log-play?gameId=3, to preselect a game. */
  readonly gameId = input<string>();

  readonly isEdit = computed(() => this.id() !== undefined);

  private readonly nav = inject(NavController);

  constructor() {
    addIcons({ close });
  }

  close(): void {
    const gameId = this.gameId();
    closePage(this.nav, gameId ? `/tabs/games/${gameId}` : '/tabs/logs');
  }
}
