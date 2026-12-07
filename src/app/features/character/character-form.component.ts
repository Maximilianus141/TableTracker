import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonModal,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';

import { characterErrorMessage } from '../../core/errors';
import type { CharacterInput } from '../../core/models';
import { ToastService } from '../../core/ui/toast.service';

import { CharacterFormService } from './character-form.service';
import { CharacterService } from './character.service';

@Component({
  selector: 'app-character-form',
  templateUrl: './character-form.component.html',
  styleUrls: ['./character-form.component.scss'],
  imports: [
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonInput,
    IonTextarea,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterFormComponent {
  private readonly form = inject(CharacterFormService);
  private readonly characters = inject(CharacterService);
  private readonly toast = inject(ToastService);

  readonly isOpen = computed(() => this.form.mode() !== null);
  readonly isEdit = computed(() => this.form.mode() === 'edit');
  readonly title = computed(() => (this.isEdit() ? 'Charakter bearbeiten' : 'Charakter anlegen'));

  readonly name = signal('');
  readonly characterClass = signal('');
  readonly level = signal('1');
  readonly maxHp = signal('10');
  readonly currentHp = signal('10');
  readonly tempHp = signal('0');
  readonly armorClass = signal('');
  readonly notes = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    addIcons({ closeOutline });

    effect(() => {
      const mode = this.form.mode();
      if (!mode) {
        return;
      }

      const character = this.form.character();
      this.error.set(null);

      if (mode === 'edit' && character) {
        this.name.set(character.name);
        this.characterClass.set(character.class ?? '');
        this.level.set(String(character.level));
        this.maxHp.set(String(character.max_hp));
        this.currentHp.set(String(character.current_hp));
        this.tempHp.set(String(character.temp_hp));
        this.armorClass.set(character.armor_class === null ? '' : String(character.armor_class));
        this.notes.set(character.notes ?? '');
        return;
      }

      this.name.set('');
      this.characterClass.set('');
      this.level.set('1');
      this.maxHp.set('10');
      this.currentHp.set('10');
      this.tempHp.set('0');
      this.armorClass.set('');
      this.notes.set('');
    });
  }

  close(): void {
    if (!this.busy()) {
      this.form.close();
    }
  }

  onDismiss(): void {
    this.form.close();
  }

  async submit(): Promise<void> {
    if (this.busy()) {
      return;
    }

    const input = this.buildInput();
    if (typeof input === 'string') {
      this.error.set(input);
      return;
    }

    this.busy.set(true);
    this.error.set(null);

    try {
      const editing = this.form.mode() === 'edit' ? this.form.character() : null;
      if (editing) {
        await this.characters.update(editing.id, input);
        await this.toast.show('Charakter gespeichert');
      } else {
        await this.characters.create(input);
        await this.toast.show('Charakter angelegt');
      }
      this.form.close();
    } catch (error) {
      this.error.set(characterErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private buildInput(): CharacterInput | string {
    const name = this.name().trim();
    if (name.length === 0) {
      return 'Bitte gib einen Namen ein.';
    }
    if (name.length > 80) {
      return 'Der Name darf höchstens 80 Zeichen lang sein.';
    }

    const level = Number(this.level());
    const maxHp = Number(this.maxHp());
    const currentHp = Number(this.currentHp());
    const tempHp = Number(this.tempHp());
    const armor = this.armorClass().trim();

    if (!Number.isInteger(level) || level < 1) {
      return 'Die Stufe muss mindestens 1 sein.';
    }
    if (!Number.isInteger(maxHp) || maxHp < 1) {
      return 'Die Max-HP müssen mindestens 1 sein.';
    }
    if (!Number.isInteger(currentHp) || currentHp < 0 || currentHp > maxHp) {
      return 'Die aktuellen HP müssen zwischen 0 und Max-HP liegen.';
    }
    if (!Number.isInteger(tempHp) || tempHp < 0) {
      return 'Temp-HP dürfen nicht negativ sein.';
    }
    if (armor !== '' && (!Number.isInteger(Number(armor)) || Number(armor) < 0)) {
      return 'Die Rüstungsklasse muss eine Zahl ab 0 sein.';
    }

    return {
      name,
      class: this.characterClass().trim() || null,
      level,
      max_hp: maxHp,
      current_hp: currentHp,
      temp_hp: tempHp,
      armor_class: armor === '' ? null : Number(armor),
      notes: this.notes().trim() || null,
    };
  }
}
