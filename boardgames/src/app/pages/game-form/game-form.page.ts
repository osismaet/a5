import { Component, computed, inject, input } from '@angular/core';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonToolbar, NavController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { close } from 'ionicons/icons';

import { closePage } from '../../utils/navigation';

/** One page for both routes: /game/new (add) and /game/:id/edit (edit). */
@Component({
  selector: 'app-game-form',
  templateUrl: './game-form.page.html',
  styleUrls: ['./game-form.page.scss'],
  imports: [IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonToolbar],
})
export class GameFormPage {
  /** Only set on /game/:id/edit. */
  readonly id = input<string>();
  readonly isEdit = computed(() => this.id() !== undefined);

  private readonly nav = inject(NavController);

  constructor() {
    addIcons({ close });
  }

  close(): void {
    closePage(this.nav, this.isEdit() ? `/tabs/games/${this.id()}` : '/tabs/games');
  }
}
