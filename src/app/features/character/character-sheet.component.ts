import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { IonButton } from '@ionic/angular';

import { characterErrorMessage } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import type { Character } from '../../core/models';

import { CharacterService } from './character.service';

@Component({
  selector: 'app-character-sheet',
  templateUrl: './character-sheet.component.html',
  styleUrls: ['./character-sheet.component.scss'],
  imports: [IonButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterSheetComponent {
  readonly character = input.required<Character>();
  readonly isSelf = input(false);
  readonly edit = output<void>();
  readonly remove = output<void>();

  private readonly characters = inject(CharacterService);
  readonly i18n = inject(I18nService);
  readonly updating = signal(false);
  readonly error = signal<string | null>(null);

  readonly initial = computed(() => {
    const name = this.character().name.trim();
    return name.length > 0 ? name.charAt(0).toUpperCase() : '?';
  });

  readonly hpPercent = computed(() => {
    const character = this.character();
    return character.max_hp > 0 ? Math.round((character.current_hp / character.max_hp) * 100) : 0;
  });

  readonly canDecrease = computed(() => this.isSelf() && !this.updating() && this.character().current_hp > 0);
  readonly canIncrease = computed(
    () => this.isSelf() && !this.updating() && this.character().current_hp < this.character().max_hp,
  );
  readonly canHeal = computed(
    () => this.isSelf() && !this.updating() && this.character().current_hp < this.character().max_hp,
  );

  async adjust(delta: number): Promise<void> {
    if (!this.isSelf() || this.updating()) {
      return;
    }

    this.updating.set(true);
    this.error.set(null);
    try {
      await this.characters.adjustHp(this.character().id, delta);
    } catch (error) {
      this.error.set(characterErrorMessage(error, (key) => this.i18n.t(key)));
    } finally {
      this.updating.set(false);
    }
  }

  async heal(): Promise<void> {
    if (!this.isSelf() || this.updating()) {
      return;
    }

    this.updating.set(true);
    this.error.set(null);
    try {
      await this.characters.heal(this.character().id);
    } catch (error) {
      this.error.set(characterErrorMessage(error, (key) => this.i18n.t(key)));
    } finally {
      this.updating.set(false);
    }
  }
}
