import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { IonContent, IonHeader, IonToolbar } from '@ionic/angular';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { GameCardComponent } from '../../components/game-card/game-card.component';
import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { StatTileComponent } from '../../components/stat-tile/stat-tile.component';
import { GameService } from '../../services/game.service';
import { formatDuration } from '../../utils/date-utils';

@Component({
  selector: 'app-stats',
  templateUrl: './stats.page.html',
  styleUrls: ['./stats.page.scss'],
  imports: [
    AsyncPipe,
    EmptyStateComponent,
    GameCardComponent,
    IonContent,
    IonHeader,
    IonToolbar,
    LogPlayFabComponent,
    StatTileComponent,
  ],
})
export class StatsPage {
  private readonly games = inject(GameService);

  readonly overall$ = this.games.overallStats$;
  readonly mostPlayed$ = this.games.mostPlayed$(5);

  readonly formatDuration = formatDuration;
}
