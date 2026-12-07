import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonButton, IonContent, IonIcon, IonNote, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, copyOutline, refreshOutline } from 'ionicons/icons';

import { I18nService } from '../../core/i18n/i18n.service';
import { ToastService } from '../../core/ui/toast.service';
import { AppHeaderComponent } from '../../shared/ui/app-header/app-header.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { CharacterCardComponent } from '../character/character-card.component';
import { CharacterDetailService } from '../character/character-detail.service';
import { CharacterFormService } from '../character/character-form.service';

import { PartySetupService } from './party-setup.service';
import { PartyService } from './party.service';

@Component({
  selector: 'app-party-page',
  templateUrl: './party.page.html',
  styleUrls: ['./party.page.scss'],
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    IonNote,
    IonSpinner,
    AppHeaderComponent,
    EmptyStateComponent,
    CharacterCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartyPage {
  readonly party = inject(PartyService);
  readonly setup = inject(PartySetupService);
  readonly detail = inject(CharacterDetailService);
  readonly form = inject(CharacterFormService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  constructor() {
    addIcons({ addOutline, copyOutline, refreshOutline });
  }

  retry(): void {
    void this.party.load(true);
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
}
