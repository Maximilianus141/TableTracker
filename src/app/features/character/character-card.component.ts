import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import type { Character } from '../../core/models';

@Component({
  selector: 'app-character-card',
  templateUrl: './character-card.component.html',
  styleUrls: ['./character-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterCardComponent {
  readonly character = input.required<Character>();
  readonly isSelf = input(false);
  readonly selected = output<string>();

  readonly initial = computed(() => {
    const name = this.character().name.trim();
    return name.length > 0 ? name.charAt(0).toUpperCase() : '?';
  });

  readonly hpPercent = computed(() => {
    const character = this.character();
    return character.max_hp > 0 ? Math.round((character.current_hp / character.max_hp) * 100) : 0;
  });

  readonly subtitle = computed(() => {
    const character = this.character();
    const parts = [character.class ?? 'Ohne Klasse', `Stufe ${character.level}`];
    if (character.armor_class !== null) {
      parts.push(`RK ${character.armor_class}`);
    }
    return parts.join(' · ');
  });
}
