import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { clearAllData, seedDemoData } from './services/demo-data';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    (window as unknown as Record<string, unknown>)['seedDemoData'] = seedDemoData;
    (window as unknown as Record<string, unknown>)['clearAllData'] = clearAllData;
  }
}
