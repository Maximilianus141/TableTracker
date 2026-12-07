import { Component, inject } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { diceOutline, peopleOutline, personOutline } from 'ionicons/icons';

import { I18nService } from '../core/i18n/i18n.service';

import { SwipeTabsDirective } from './swipe-tabs.directive';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, SwipeTabsDirective],
})
export class TabsPage {
  readonly i18n = inject(I18nService);

  constructor() {
    addIcons({ peopleOutline, personOutline, diceOutline });
  }
}
