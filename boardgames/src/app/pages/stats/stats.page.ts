import { Component } from '@angular/core';
import { IonContent, IonHeader, IonToolbar } from '@ionic/angular';

import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';

@Component({
  selector: 'app-stats',
  templateUrl: './stats.page.html',
  styleUrls: ['./stats.page.scss'],
  imports: [IonContent, IonHeader, IonToolbar, LogPlayFabComponent],
})
export class StatsPage {}
