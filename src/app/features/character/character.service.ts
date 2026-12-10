import { inject, Injectable } from '@angular/core';

import type { Character, CharacterInput } from '../../core/models';
import { NetworkService } from '../../core/network/network.service';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { SyncService } from '../../core/sync/sync.service';
import { PartyService } from '../party/party.service';

/**
 * Character writes are local-first: the signal/cache update immediately and the
 * operation goes through the persistent queue (and is flushed when online).
 */
@Injectable({ providedIn: 'root' })
export class CharacterService {
  private readonly party = inject(PartyService);
  private readonly sync = inject(SyncService);
  private readonly network = inject(NetworkService);
  private readonly supabase = inject(SupabaseService).client;
  private writeChain: Promise<void> = Promise.resolve();

  async create(input: CharacterInput): Promise<Character> {
    const party = this.party.party();
    const ownerId = this.party.currentUserId();
    if (!party || !ownerId) {
      throw new Error('errors.noParty');
    }

    const now = new Date().toISOString();
    const character: Character = {
      id: this.createId(),
      party_id: party.id,
      owner_id: ownerId,
      name: input.name,
      class: input.class,
      level: input.level,
      max_hp: input.max_hp,
      current_hp: input.current_hp,
      temp_hp: input.temp_hp,
      armor_class: input.armor_class,
      portrait_url: null,
      notes: input.notes,
      updated_at: now,
      created_at: now,
    };

    this.party.upsertLocalCharacter(character);
    await this.queueWrite(async () => {
      await this.party.cacheCurrent();
      await this.sync.enqueue({
        table: 'characters',
        operation: 'insert',
        recordId: character.id,
        payload: { ...character },
      });
    });

    return character;
  }

  async update(id: string, patch: Partial<CharacterInput>): Promise<void> {
    const current = this.find(id);
    if (!current) {
      return;
    }

    const updated: Character = {
      ...current,
      ...patch,
      updated_at: new Date().toISOString(),
    };

    this.party.upsertLocalCharacter(updated);
    await this.queueWrite(async () => {
      await this.party.cacheCurrent();
      await this.sync.enqueue({
        table: 'characters',
        operation: 'update',
        recordId: id,
        payload: { ...patch },
      });
    });
  }

  async remove(id: string): Promise<void> {
    if (!this.find(id)) {
      return;
    }

    this.party.removeLocalCharacter(id);
    await this.queueWrite(async () => {
      await this.party.cacheCurrent();
      await this.sync.enqueue({
        table: 'characters',
        operation: 'delete',
        recordId: id,
        payload: {},
      });
    });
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

  async transfer(id: string, newOwnerId: string): Promise<void> {
    if (!this.network.connected()) {
      throw new Error('errors.offlineAction');
    }

    const { error } = await this.supabase.rpc('transfer_character', {
      p_character: id,
      p_new_owner: newOwnerId,
    });

    if (error) {
      throw error;
    }

    await this.party.load(true);
  }

  private queueWrite(work: () => Promise<void>): Promise<void> {
    const next = this.writeChain.then(work, work);
    this.writeChain = next.catch(() => undefined);
    return next;
  }

  private find(id: string): Character | null {
    return this.party.characters().find((character) => character.id === id) ?? null;
  }

  private createId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}
