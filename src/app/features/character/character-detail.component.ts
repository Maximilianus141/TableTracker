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
import { closeOutline } from 'ionicons/icons';

import { characterErrorMessage } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import type { Character } from '../../core/models';
import { ToastService } from '../../core/ui/toast.service';
import { PartyService } from '../party/party.service';

import { CharacterDetailService } from './character-detail.service';
import { CharacterFormService } from './character-form.service';
import { CharacterSheetComponent } from './character-sheet.component';
import { CharacterService } from './character.service';

@Component({
  selector: 'app-character-detail',
  templateUrl: './character-detail.component.html',
  styleUrls: ['./character-detail.component.scss'],
  imports: [
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    CharacterSheetComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterDetailComponent {
  readonly detail = inject(CharacterDetailService);
  readonly party = inject(PartyService);
  private readonly form = inject(CharacterFormService);
  private readonly characters = inject(CharacterService);
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly isOpen = computed(() => this.detail.character() !== null);

  constructor() {
    addIcons({ closeOutline });
  }

  close(): void {
    this.detail.close();
  }

  edit(character: Character): void {
    this.detail.close();
    this.form.openEdit(character);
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
      this.detail.close();
      await this.toast.show(this.i18n.t('toast.characterDeleted'));
    } catch (error) {
      await this.toast.show(
        characterErrorMessage(error, (key) => this.i18n.t(key)),
        'danger',
      );
    }
  }
}
