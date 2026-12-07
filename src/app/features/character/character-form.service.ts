import { Injectable, signal } from '@angular/core';

import type { Character } from '../../core/models';

export type CharacterFormMode = 'create' | 'edit';

@Injectable({ providedIn: 'root' })
export class CharacterFormService {
  private readonly modeSignal = signal<CharacterFormMode | null>(null);
  private readonly characterSignal = signal<Character | null>(null);

  readonly mode = this.modeSignal.asReadonly();
  readonly character = this.characterSignal.asReadonly();

  openCreate(): void {
    this.characterSignal.set(null);
    this.modeSignal.set('create');
  }

  openEdit(character: Character): void {
    this.characterSignal.set(character);
    this.modeSignal.set('edit');
  }

  close(): void {
    this.modeSignal.set(null);
  }
}
