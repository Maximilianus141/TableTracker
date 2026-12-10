import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonModal,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline, copyOutline } from 'ionicons/icons';

import { APP_NAME, APP_VERSION } from '../../core/app-info';
import { AuthService } from '../../core/auth/auth.service';
import { partyErrorMessage } from '../../core/errors';
import { I18nService, type Language } from '../../core/i18n/i18n.service';
import { ConnectionService } from '../../core/network/connection.service';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { SyncService } from '../../core/sync/sync.service';
import { SettingsService } from '../../core/ui/settings.service';
import { ThemeService } from '../../core/ui/theme.service';
import { ToastService } from '../../core/ui/toast.service';
import { PartySetupService } from '../party/party-setup.service';
import { PartyService } from '../party/party.service';

@Component({
  selector: 'app-settings-sheet',
  templateUrl: './settings-sheet.component.html',
  styleUrls: ['./settings-sheet.component.scss'],
  imports: [
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonToggle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSheetComponent {
  readonly auth = inject(AuthService);
  readonly connection = inject(ConnectionService);
  readonly party = inject(PartyService);
  readonly sync = inject(SyncService);
  readonly theme = inject(ThemeService);
  readonly notifications = inject(NotificationsService);
  readonly i18n = inject(I18nService);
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
        return this.i18n.t('auth.ready');
      case 'error':
        return this.i18n.t('auth.error');
      default:
        return this.i18n.t('auth.connecting');
    }
  });

  readonly lastSyncLabel = computed(() => {
    const value = this.sync.lastSyncedAt();
    if (!value) {
      return this.i18n.t('settings.sync.never');
    }

    return new Date(value).toLocaleString(this.i18n.language(), {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  });

  readonly authError = computed(() => {
    const error = this.auth.error();
    if (!error) {
      return null;
    }

    if (error.includes('Anonymous sign-ins are disabled')) {
      return this.i18n.t('auth.error.anonymousDisabled');
    }

    if (error === 'auth.error.unknown') {
      return this.i18n.t('auth.error.unknown');
    }

    return error;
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

  setLanguage(value: string): void {
    if (value === 'de' || value === 'en') {
      this.i18n.setLanguage(value as Language);
    }
  }

  async copyCode(): Promise<void> {
    const code = this.party.party()?.invite_code;
    if (!code) {
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      await this.toast.show(this.i18n.t('toast.codeCopied'));
    } catch {
      await this.toast.show(this.i18n.t('toast.copyFailed'), 'danger');
    }
  }

  async confirmLeave(): Promise<void> {
    const party = this.party.party();
    if (!party) {
      return;
    }

    const alert = await this.alert.create({
      header: this.i18n.t('settings.leave.title'),
      message: this.i18n.t(
        this.party.members().length <= 1
          ? 'settings.leave.lastMessage'
          : this.party.isOwner()
            ? 'settings.leave.ownerMessage'
            : 'settings.leave.message',
        { name: party.name },
      ),
      buttons: [
        { text: this.i18n.t('common.cancel'), role: 'cancel' },
        {
          text: this.i18n.t('settings.leave.confirm'),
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
    await Promise.all([this.connection.check(), this.auth.retry(), this.sync.flush(), this.party.load(true)]);
  }

  async syncNow(): Promise<void> {
    await this.sync.flush();
    await this.party.load(true);
    await this.connection.check();
  }

  async setNotifications(enabled: boolean): Promise<void> {
    const result = await this.notifications.setEnabled(enabled);
    if (enabled && !result) {
      await this.toast.show(this.i18n.t('settings.notifications.denied'), 'danger');
    }
  }

  async testNotification(): Promise<void> {
    if (!this.notifications.isSupported) {
      await this.toast.show(this.i18n.t('settings.notifications.unsupported'));
      return;
    }

    const result = await this.notifications.notifyTest();
    if (!result) {
      await this.toast.show(this.i18n.t('settings.notifications.denied'), 'danger');
    }
  }

  private async leave(): Promise<void> {
    try {
      await this.party.leaveParty();
      await this.toast.show(this.i18n.t('toast.partyLeft'));
    } catch (error) {
      await this.toast.show(
        partyErrorMessage(error, (key) => this.i18n.t(key)),
        'danger',
      );
    }
  }
}
