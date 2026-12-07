import { computed, inject, Injectable, signal } from '@angular/core';

import { errorMessage } from '../../core/errors';
import type { InventoryInput, InventoryItem } from '../../core/models';
import { SupabaseService } from '../../core/supabase/supabase.service';

/**
 * Inventory of the selected character. Writes are protected by RLS: only the
 * character owner may insert, update or delete items.
 */
@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly supabase = inject(SupabaseService).client;

  private readonly itemsSignal = signal<InventoryItem[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly selectedIdSignal = signal<string | null>(null);
  private characterId: string | null = null;
  private loadKey: string | null = null;
  private loadPromise: Promise<void> | null = null;

  readonly items = this.itemsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly selectedId = this.selectedIdSignal.asReadonly();
  readonly selectedItem = computed(() => this.items().find((item) => item.id === this.selectedId()) ?? null);

  load(characterId: string, force = false): Promise<void> {
    if (!force && this.loadKey === characterId && this.loadPromise) {
      return this.loadPromise;
    }

    this.characterId = characterId;
    this.loadKey = characterId;
    this.loadPromise = this.loadInternal(characterId);
    return this.loadPromise;
  }

  clear(): void {
    this.characterId = null;
    this.loadKey = null;
    this.loadPromise = null;
    this.itemsSignal.set([]);
    this.selectedIdSignal.set(null);
    this.errorSignal.set(null);
    this.loadingSignal.set(false);
  }

  select(id: string | null): void {
    this.selectedIdSignal.set(id);
  }

  async create(input: InventoryInput): Promise<InventoryItem> {
    if (!this.characterId) {
      throw new Error('errors.noCharacter');
    }

    const { data, error } = await this.supabase
      .from('inventory_items')
      .insert({ ...input, character_id: this.characterId })
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    const item = data as InventoryItem;
    this.itemsSignal.update((items) => [...items, item]);
    this.select(item.id);
    return item;
  }

  async update(id: string, patch: Partial<InventoryInput>): Promise<void> {
    const { data, error } = await this.supabase.from('inventory_items').update(patch).eq('id', id).select('*').single();

    if (error) {
      throw error;
    }

    const updated = data as InventoryItem;
    this.itemsSignal.update((items) => items.map((item) => (item.id === id ? updated : item)));
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.supabase.from('inventory_items').delete().eq('id', id);

    if (error) {
      throw error;
    }

    this.itemsSignal.update((items) => items.filter((item) => item.id !== id));
    if (this.selectedIdSignal() === id) {
      this.selectedIdSignal.set(this.itemsSignal()[0]?.id ?? null);
    }
  }

  async toggleEquipped(item: InventoryItem): Promise<void> {
    await this.update(item.id, { equipped: !item.equipped });
  }

  private async loadInternal(characterId: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const { data, error } = await this.supabase
        .from('inventory_items')
        .select('*')
        .eq('character_id', characterId)
        .order('created_at')
        .returns<InventoryItem[]>();

      if (error) {
        throw error;
      }

      const items = data ?? [];
      this.itemsSignal.set(items);

      const selected = this.selectedIdSignal();
      if (!selected || !items.some((item) => item.id === selected)) {
        this.selectedIdSignal.set(items[0]?.id ?? null);
      }
    } catch (error) {
      this.errorSignal.set(errorMessage(error));
    } finally {
      this.loadingSignal.set(false);
    }
  }
}
