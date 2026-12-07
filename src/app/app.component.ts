import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { SettingsSheetComponent } from './features/settings/settings-sheet.component';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet, SettingsSheetComponent],
})
export class AppComponent {
  constructor() {}
}
