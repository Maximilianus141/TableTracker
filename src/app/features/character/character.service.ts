import { inject, Injectable, signal } from '@angular/core';

import type { Character, CharacterInput } from '../../core/models';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { PartyService } from '../party/party.service';

@Injectable({ providedIn: 'root' })
export class CharacterService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly party = inject(PartyService);
  private readonly updatingSignal = signal(false);

  readonly updating = this.updatingSignal.asReadonly();

  async create(input: CharacterInput): Promise<Character> {
    const party = this.party.party();
    const ownerId = this.party.currentUserId();
    if (!party || !ownerId) {
      throw new Error('Keine aktive Gruppe.');
    }

    const { data, error } = await this.supabase
      .from('characters')
      .insert({ ...input, party_id: party.id, owner_id: ownerId })
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    await this.party.refreshCharacters();
    return data as Character;
  }

  async update(id: string, patch: Partial<CharacterInput>): Promise<void> {
    const { error } = await this.supabase.from('characters').update(patch).eq('id', id);
    if (error) {
      throw error;
    }

    await this.party.refreshCharacters();
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.supabase.from('characters').delete().eq('id', id);
    if (error) {
      throw error;
    }

    await this.party.refreshCharacters();
  }

  async adjustHp(id: string, delta: number): Promise<void> {
    const character = this.find(id);
    if (!character) {
      return;
    }

    const next = Math.min(character.max_hp, Math.max(0, character.current_hp + delta));
    if (next === character.current_hp) {
      return;
    }

    await this.update(id, { current_hp: next });
  }

  async heal(id: string): Promise<void> {
    await this.update(id, { current_hp: this.find(id)?.max_hp ?? 0 });
  }

  private find(id: string): Character | null {
    return this.party.characters().find((character) => character.id === id) ?? null;
  }
}
