import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';

import { partyErrorMessage } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import { ToastService } from '../../core/ui/toast.service';

import { PartySetupService } from './party-setup.service';
import { PartyService } from './party.service';

@Component({
  selector: 'app-party-setup',
  templateUrl: './party-setup.component.html',
  styleUrls: ['./party-setup.component.scss'],
  imports: [IonModal, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartySetupComponent {
  private readonly setup = inject(PartySetupService);
  private readonly party = inject(PartyService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly isOpen = computed(() => this.setup.mode() !== null);
  readonly isCreate = computed(() => this.setup.mode() === 'create');
  readonly title = computed(() => this.i18n.t(this.isCreate() ? 'setup.create.title' : 'setup.join.title'));

  readonly name = signal('');
  readonly code = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    addIcons({ closeOutline });

    effect(() => {
      if (this.setup.mode() !== null) {
        this.error.set(null);
      }
    });
  }

  close(): void {
    if (this.busy()) {
      return;
    }
    this.reset();
    this.setup.close();
  }

  onDismiss(): void {
    this.reset();
    this.setup.close();
  }

  async submit(): Promise<void> {
    if (this.busy()) {
      return;
    }

    if (this.isCreate() && this.name().trim().length === 0) {
      this.error.set(this.i18n.t('setup.error.name'));
      return;
    }

    if (!this.isCreate() && this.code().trim().length === 0) {
      this.error.set(this.i18n.t('setup.error.code'));
      return;
    }

    this.busy.set(true);
    this.error.set(null);

    try {
      if (this.isCreate()) {
        await this.party.createParty(this.name());
        await this.toast.show(this.i18n.t('toast.partyCreated'));
      } else {
        await this.party.joinParty(this.code());
        await this.toast.show(this.i18n.t('toast.partyJoined'));
      }

      this.reset();
      this.setup.close();
    } catch (error) {
      this.error.set(partyErrorMessage(error, (key) => this.i18n.t(key)));
    } finally {
      this.busy.set(false);
    }
  }

  private reset(): void {
    this.name.set('');
    this.code.set('');
    this.error.set(null);
  }
}
