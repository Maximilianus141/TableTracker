import { computed, inject, Injectable, signal } from '@angular/core';

import { errorMessage, isNetworkError } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import type { InventoryInput, InventoryItem } from '../../core/models';
import { NetworkService } from '../../core/network/network.service';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { OfflineCacheService } from '../../core/sync/offline-cache.service';
import { SyncService } from '../../core/sync/sync.service';

/**
 * Inventory is cached per character and written local-first. Every mutation is
 * queued, so it survives an app restart and syncs when the connection returns.
 */
@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly i18n = inject(I18nService);
  private readonly cache = inject(OfflineCacheService);
  private readonly sync = inject(SyncService);
  private readonly network = inject(NetworkService);

  private readonly itemsSignal = signal<InventoryItem[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly selectedIdSignal = signal<string | null>(null);
  private characterId: string | null = null;
  private loadKey: string | null = null;
  private loadPromise: Promise<void> | null = null;
  private writeChain: Promise<void> = Promise.resolve();

  readonly items = this.itemsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly selectedId = this.selectedIdSignal.asReadonly();
  readonly selectedItem = computed(() => this.items().find((item) => item.id === this.selectedId()) ?? null);

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        void this.handleOnline();
      });
    }
  }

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

    const now = new Date().toISOString();
    const item: InventoryItem = {
      id: this.createId(),
      character_id: this.characterId,
      name: input.name,
      category: input.category,
      icon: input.icon,
      quantity: input.quantity,
      description: input.description,
      equipped: input.equipped,
      updated_at: now,
      created_at: now,
    };

    this.itemsSignal.update((items) => [...items, item]);
    this.select(item.id);
    await this.queueWrite(async () => {
      await this.saveCache();
      await this.sync.enqueue({
        table: 'inventory_items',
        operation: 'insert',
        recordId: item.id,
        payload: { ...item },
      });
    });

    return item;
  }

  async update(id: string, patch: Partial<InventoryInput>): Promise<void> {
    const current = this.items().find((item) => item.id === id);
    if (!current) {
      return;
    }

    const updated: InventoryItem = {
      ...current,
      ...patch,
      updated_at: new Date().toISOString(),
    };

    this.itemsSignal.update((items) => items.map((item) => (item.id === id ? updated : item)));
    await this.queueWrite(async () => {
      await this.saveCache();
      await this.sync.enqueue({
        table: 'inventory_items',
        operation: 'update',
        recordId: id,
        payload: { ...patch },
      });
    });
  }

  async remove(id: string): Promise<void> {
    this.itemsSignal.update((items) => items.filter((item) => item.id !== id));
    if (this.selectedIdSignal() === id) {
      this.selectedIdSignal.set(this.itemsSignal()[0]?.id ?? null);
    }
    await this.queueWrite(async () => {
      await this.saveCache();
      await this.sync.enqueue({
        table: 'inventory_items',
        operation: 'delete',
        recordId: id,
        payload: {},
      });
    });
  }

  async toggleEquipped(item: InventoryItem): Promise<void> {
    const current = this.items().find((entry) => entry.id === item.id);
    if (!current) {
      return;
    }

    await this.update(item.id, { equipped: !current.equipped });
  }

  private async loadInternal(characterId: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    let hasCache = false;

    try {
      const cached = await this.cache.getInventory(characterId);
      if (cached) {
        this.itemsSignal.set(cached.items);
        this.ensureSelection();
        hasCache = true;
      }

      if (!this.network.connected()) {
        if (!hasCache) {
          this.errorSignal.set(this.i18n.t('errors.offlineNoCache'));
        }
        return;
      }

      await this.sync.flush();
      if (this.sync.pendingCount() > 0 && hasCache) {
        return;
      }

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
      this.ensureSelection();
      await this.cache.saveInventory({
        characterId,
        items,
        cachedAt: new Date().toISOString(),
      });
    } catch (error) {
      if (hasCache && isNetworkError(error)) {
        return;
      }

      this.errorSignal.set(errorMessage(error));
      if (!hasCache) {
        this.itemsSignal.set([]);
      }
    } finally {
      this.loadingSignal.set(false);
    }
  }

  private async handleOnline(): Promise<void> {
    await this.sync.flush();
    if (this.characterId) {
      this.loadPromise = null;
      await this.load(this.characterId, true);
    }
  }

  private ensureSelection(): void {
    const selected = this.selectedIdSignal();
    if (!selected || !this.items().some((item) => item.id === selected)) {
      this.selectedIdSignal.set(this.items()[0]?.id ?? null);
    }
  }

  private queueWrite(work: () => Promise<void>): Promise<void> {
    const next = this.writeChain.then(work, work);
    this.writeChain = next.catch(() => undefined);
    return next;
  }

  private async saveCache(): Promise<void> {
    if (!this.characterId) {
      return;
    }

    await this.cache.saveInventory({
      characterId: this.characterId,
      items: this.itemsSignal(),
      cachedAt: new Date().toISOString(),
    });
  }

  private createId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}
