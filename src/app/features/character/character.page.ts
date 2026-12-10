import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AlertController, IonButton, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, peopleOutline } from 'ionicons/icons';

import { characterErrorMessage } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import type { Character, PartyMemberWithProfile } from '../../core/models';
import { ToastService } from '../../core/ui/toast.service';
import { AppHeaderComponent } from '../../shared/ui/app-header/app-header.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { PartySetupService } from '../party/party-setup.service';
import { PartyService } from '../party/party.service';

import { CharacterFormService } from './character-form.service';
import { CharacterSheetComponent } from './character-sheet.component';
import { CharacterService } from './character.service';

@Component({
  selector: 'app-character-page',
  templateUrl: './character.page.html',
  styleUrls: ['./character.page.scss'],
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    AppHeaderComponent,
    EmptyStateComponent,
    CharacterSheetComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterPage {
  readonly party = inject(PartyService);
  readonly form = inject(CharacterFormService);
  readonly setup = inject(PartySetupService);
  private readonly characters = inject(CharacterService);
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  constructor() {
    addIcons({ addOutline, peopleOutline });
  }

  async confirmTransfer(character: Character): Promise<void> {
    const currentUserId = this.party.currentUserId();
    const others = this.party.members().filter((member) => member.user_id !== currentUserId);

    if (others.length === 0) {
      await this.toast.show(this.i18n.t('character.transfer.none'));
      return;
    }

    const nameCounts = new Map<string, number>();
    const labels = others.map((member) => {
      const label = this.memberLabel(member);
      nameCounts.set(label, (nameCounts.get(label) ?? 0) + 1);
      return label;
    });

    const inputs = others.map((member, index) => {
      const label = labels[index];
      const uniqueLabel = (nameCounts.get(label) ?? 0) > 1 ? `${label} (${member.user_id.slice(0, 4)})` : label;

      return {
        type: 'radio' as const,
        name: 'owner',
        label: uniqueLabel,
        value: member.user_id,
        checked: index === 0,
      };
    });

    const alert = await this.alert.create({
      header: this.i18n.t('character.transfer.title'),
      message: this.i18n.t('character.transfer.message', { name: character.name }),
      inputs,
      buttons: [
        { text: this.i18n.t('common.cancel'), role: 'cancel' },
        {
          text: this.i18n.t('character.transfer.confirm'),
          handler: (value) => {
            const target = typeof value === 'string' ? value : ((value as { owner?: string } | null)?.owner ?? null);
            if (!target) {
              return false;
            }

            void this.transferCharacter(character, target);
            return true;
          },
        },
      ],
    });

    await alert.present();
  }

  private memberLabel(member: PartyMemberWithProfile): string {
    const name = member.profile?.display_name?.trim();
    const base =
      name && name.length > 0 ? name : this.i18n.t('character.transfer.member', { id: member.user_id.slice(0, 4) });
    return member.role === 'gm' ? `${base} · ${this.i18n.t('character.transfer.ownerTag')}` : base;
  }

  private async transferCharacter(character: Character, newOwnerId: string): Promise<void> {
    try {
      await this.characters.transfer(character.id, newOwnerId);
      await this.toast.show(this.i18n.t('toast.characterTransferred', { name: character.name }));
    } catch (error) {
      await this.toast.show(
        characterErrorMessage(error, (key) => this.i18n.t(key)),
        'danger',
      );
    }
  }

  async confirmDelete(character: Character): Promise<void> {
    const alert = await this.alert.create({
      header: this.i18n.t('character.delete.title'),
      message: this.i18n.t('character.delete.message', { name: character.name }),
      buttons: [
        { text: this.i18n.t('common.cancel'), role: 'cancel' },
        {
          text: this.i18n.t('common.delete'),
          role: 'destructive',
          handler: () => {
            void this.remove(character);
          },
        },
      ],
    });

    await alert.present();
  }

  private async remove(character: Character): Promise<void> {
    try {
      await this.characters.remove(character.id);
      await this.toast.show(this.i18n.t('toast.characterDeleted'));
    } catch (error) {
      await this.toast.show(
        characterErrorMessage(error, (key) => this.i18n.t(key)),
        'danger',
      );
    }
  }
}
