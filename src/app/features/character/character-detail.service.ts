import { computed, inject, Injectable, signal } from '@angular/core';

import { PartyService } from '../party/party.service';

@Injectable({ providedIn: 'root' })
export class CharacterDetailService {
  private readonly party = inject(PartyService);
  private readonly characterIdSignal = signal<string | null>(null);

  readonly character = computed(
    () => this.party.characters().find((character) => character.id === this.characterIdSignal()) ?? null,
  );

  open(id: string): void {
    this.characterIdSignal.set(id);
  }

  close(): void {
    this.characterIdSignal.set(null);
  }
}
