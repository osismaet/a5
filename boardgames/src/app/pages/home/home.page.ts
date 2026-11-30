import { Component } from '@angular/core';
import { IonContent, IonHeader, IonToolbar } from '@ionic/angular';

import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [IonContent, IonHeader, IonToolbar, LogPlayFabComponent],
})
export class HomePage {}
