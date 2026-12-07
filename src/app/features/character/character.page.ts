import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AlertController, IonButton, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, peopleOutline } from 'ionicons/icons';

import { errorMessage } from '../../core/errors';
import type { Character } from '../../core/models';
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

  constructor() {
    addIcons({ addOutline, peopleOutline });
  }

  async confirmDelete(character: Character): Promise<void> {
    const alert = await this.alert.create({
      header: 'Charakter löschen?',
      message: `„${character.name}“ und das zugehörige Inventar werden dauerhaft gelöscht.`,
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Löschen',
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
      await this.toast.show('Charakter gelöscht');
    } catch (error) {
      await this.toast.show(errorMessage(error), 'danger');
    }
  }
}
