import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';

import { APP_NAME, APP_VERSION } from '../../core/app-info';
import { AuthService } from '../../core/auth/auth.service';
import { ConnectionService } from '../../core/network/connection.service';
import { SettingsService } from '../../core/ui/settings.service';

@Component({
  selector: 'app-settings-sheet',
  templateUrl: './settings-sheet.component.html',
  styleUrls: ['./settings-sheet.component.scss'],
  imports: [IonModal, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSheetComponent {
  readonly auth = inject(AuthService);
  readonly connection = inject(ConnectionService);
  private readonly settings = inject(SettingsService);

  readonly isOpen = this.settings.isOpen;
  readonly appName = APP_NAME;
  readonly version = APP_VERSION;

  readonly authLabel = computed(() => {
    switch (this.auth.status()) {
      case 'ready':
        return 'Anonym angemeldet';
      case 'error':
        return 'Nicht angemeldet';
      default:
        return 'Anmeldung läuft …';
    }
  });

  constructor() {
    addIcons({ closeOutline });
  }

  close(): void {
    this.settings.close();
  }

  async retry(): Promise<void> {
    await Promise.all([this.connection.check(), this.auth.retry()]);
  }
}
