import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline, copyOutline } from 'ionicons/icons';

import { APP_NAME, APP_VERSION } from '../../core/app-info';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/errors';
import { ConnectionService } from '../../core/network/connection.service';
import { SettingsService } from '../../core/ui/settings.service';
import { ToastService } from '../../core/ui/toast.service';
import { PartySetupService } from '../party/party-setup.service';
import { PartyService } from '../party/party.service';

@Component({
  selector: 'app-settings-sheet',
  templateUrl: './settings-sheet.component.html',
  styleUrls: ['./settings-sheet.component.scss'],
  imports: [IonModal, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSheetComponent {
  readonly auth = inject(AuthService);
  readonly connection = inject(ConnectionService);
  readonly party = inject(PartyService);
  private readonly settings = inject(SettingsService);
  private readonly setup = inject(PartySetupService);
  private readonly toast = inject(ToastService);
  private readonly alert = inject(AlertController);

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
    addIcons({ closeOutline, copyOutline });
  }

  close(): void {
    this.settings.close();
  }

  openCreate(): void {
    this.setup.openCreate();
  }

  openJoin(): void {
    this.setup.openJoin();
  }

  async copyCode(): Promise<void> {
    const code = this.party.party()?.invite_code;
    if (!code) {
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      await this.toast.show('Einladungscode kopiert');
    } catch {
      await this.toast.show('Kopieren nicht möglich', 'danger');
    }
  }

  async confirmLeave(): Promise<void> {
    const party = this.party.party();
    if (!party) {
      return;
    }

    const alert = await this.alert.create({
      header: 'Gruppe verlassen?',
      message: `Du verlässt „${party.name}“. Deine Charaktere bleiben in der Gruppe.`,
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Verlassen',
          role: 'destructive',
          handler: () => {
            void this.leave();
          },
        },
      ],
    });

    await alert.present();
  }

  async retry(): Promise<void> {
    await Promise.all([this.connection.check(), this.auth.retry(), this.party.load(true)]);
  }

  private async leave(): Promise<void> {
    try {
      await this.party.leaveParty();
      await this.toast.show('Gruppe verlassen');
    } catch (error) {
      await this.toast.show(errorMessage(error), 'danger');
    }
  }
}
