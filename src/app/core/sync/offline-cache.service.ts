import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import type { Character, DiceRoll, InventoryItem, Party, PartyMemberWithProfile } from '../models';

export interface PartySnapshot {
  party: Party;
  members: PartyMemberWithProfile[];
  characters: Character[];
  cachedAt: string;
}

export interface InventorySnapshot {
  characterId: string;
  items: InventoryItem[];
  cachedAt: string;
}

export interface DiceSnapshot {
  partyId: string;
  rolls: DiceRoll[];
  cachedAt: string;
}

const PARTY_PREFIX = 'tabletrack.party.';
const INVENTORY_PREFIX = 'tabletrack.inventory.';
const DICE_PREFIX = 'tabletrack.dice.';

/** Durable, small snapshots used when the app starts or runs offline. */
@Injectable({ providedIn: 'root' })
export class OfflineCacheService {
  private readonly writes = new Map<string, Promise<void>>();

  async getParty(partyId: string): Promise<PartySnapshot | null> {
    return this.read<PartySnapshot>(`${PARTY_PREFIX}${partyId}`);
  }

  async saveParty(snapshot: PartySnapshot): Promise<void> {
    await this.write(`${PARTY_PREFIX}${snapshot.party.id}`, snapshot);
  }

  async clearParty(partyId: string): Promise<void> {
    await this.remove(`${PARTY_PREFIX}${partyId}`);
  }

  async getInventory(characterId: string): Promise<InventorySnapshot | null> {
    return this.read<InventorySnapshot>(`${INVENTORY_PREFIX}${characterId}`);
  }

  async saveInventory(snapshot: InventorySnapshot): Promise<void> {
    await this.write(`${INVENTORY_PREFIX}${snapshot.characterId}`, snapshot);
  }

  async getDice(partyId: string): Promise<DiceSnapshot | null> {
    return this.read<DiceSnapshot>(`${DICE_PREFIX}${partyId}`);
  }

  async saveDice(snapshot: DiceSnapshot): Promise<void> {
    await this.write(`${DICE_PREFIX}${snapshot.partyId}`, snapshot);
  }

  private async read<T>(key: string): Promise<T | null> {
    const pending = this.writes.get(key);
    if (pending) {
      await pending;
    }

    try {
      const { value } = await Preferences.get({ key });
      return value ? (JSON.parse(value) as T) : null;
    } catch {
      return null;
    }
  }

  private write(key: string, value: unknown): Promise<void> {
    const previous = this.writes.get(key) ?? Promise.resolve();
    const next = previous.then(() => Preferences.set({ key, value: JSON.stringify(value) })).catch(() => undefined);

    this.writes.set(key, next);
    return next;
  }

  private remove(key: string): Promise<void> {
    const previous = this.writes.get(key) ?? Promise.resolve();
    const next = previous.then(() => Preferences.remove({ key })).catch(() => undefined);

    this.writes.set(key, next);
    return next;
  }
}
