import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { IonButton, IonButtons, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { settingsOutline } from 'ionicons/icons';

import { I18nService } from '../../../core/i18n/i18n.service';
import { ConnectionService } from '../../../core/network/connection.service';
import { SettingsService } from '../../../core/ui/settings.service';

@Component({
  selector: 'app-header',
  templateUrl: './app-header.component.html',
  styleUrls: ['./app-header.component.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppHeaderComponent {
  readonly heading = input.required<string>();
  readonly connection = inject(ConnectionService);
  readonly settings = inject(SettingsService);
  readonly i18n = inject(I18nService);

  constructor() {
    addIcons({ settingsOutline });
  }
}
