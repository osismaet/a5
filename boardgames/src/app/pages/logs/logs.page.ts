import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { IonContent, IonHeader, IonToolbar } from '@ionic/angular';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { PlayCardComponent } from '../../components/play-card/play-card.component';
import { PlayService } from '../../services/play.service';

@Component({
  selector: 'app-logs',
  templateUrl: './logs.page.html',
  styleUrls: ['./logs.page.scss'],
  imports: [
    AsyncPipe,
    EmptyStateComponent,
    IonContent,
    IonHeader,
    IonToolbar,
    LogPlayFabComponent,
    PlayCardComponent,
  ],
})
export class LogsPage {
  readonly plays$ = inject(PlayService).plays$;
}
