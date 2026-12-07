import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { CharacterDetailComponent } from './features/character/character-detail.component';
import { CharacterFormComponent } from './features/character/character-form.component';
import { InventoryFormComponent } from './features/inventory/inventory-form.component';
import { PartySetupComponent } from './features/party/party-setup.component';
import { SettingsSheetComponent } from './features/settings/settings-sheet.component';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [
    IonApp,
    IonRouterOutlet,
    SettingsSheetComponent,
    PartySetupComponent,
    CharacterFormComponent,
    CharacterDetailComponent,
    InventoryFormComponent,
  ],
})
export class AppComponent {
  constructor() {}
}
