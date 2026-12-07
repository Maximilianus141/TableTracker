import { computed, inject, Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import { AuthService } from '../auth/auth.service';
import { errorMessage, isNetworkError } from '../errors';
import { NetworkService } from '../network/network.service';
import { SupabaseService } from '../supabase/supabase.service';

import type { NewQueuedOperation, QueuedOperation } from './sync.models';

const QUEUE_KEY = 'tabletrack.syncQueue';
const LAST_SYNC_KEY = 'tabletrack.lastSync';

/**
 * Persistent write-behind queue. Mutations made offline are stored in
 * Preferences and replayed in order when the connection returns.
 */
@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);
  private readonly network = inject(NetworkService);

  private readonly queueSignal = signal<QueuedOperation[]>([]);
  private readonly syncingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly lastSyncedSignal = signal<string | null>(null);

  private initialized = false;
  private flushPromise: Promise<void> | null = null;
  private flushRequested = false;
  private persistChain: Promise<void> = Promise.resolve();

  private readonly onlineHandler = (): void => {
    void this.flush();
  };

  readonly queue = this.queueSignal.asReadonly();
  readonly pendingCount = computed(() => this.queue().length);
  readonly pendingCharacterIds = computed(
    () =>
      new Set(
        this.queue()
          .filter((operation) => operation.table === 'characters')
          .map((operation) => operation.recordId),
      ),
  );
  readonly syncing = this.syncingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly lastSyncedAt = this.lastSyncedSignal.asReadonly();

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    const [queue, lastSync] = await Promise.all([
      Preferences.get({ key: QUEUE_KEY }),
      Preferences.get({ key: LAST_SYNC_KEY }),
    ]);

    this.queueSignal.set(this.parseQueue(queue.value));
    this.lastSyncedSignal.set(lastSync.value ?? null);

    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.onlineHandler);
    }

    if (this.network.connected()) {
      await this.flush();
    }
  }

  async enqueue(operation: NewQueuedOperation): Promise<void> {
    const item: QueuedOperation = {
      ...operation,
      id: this.createId(),
      createdAt: new Date().toISOString(),
    };

    this.queueSignal.update((queue) => [...queue, item]);
    await this.persistQueue();

    if (this.network.connected()) {
      void this.flush();
    }
  }

  flush(): Promise<void> {
    if (this.flushPromise) {
      this.flushRequested = true;
      return this.flushPromise;
    }

    this.flushPromise = this.flushInternal().finally(() => {
      this.flushPromise = null;
      const retry = this.flushRequested;
      this.flushRequested = false;

      if (
        retry &&
        this.queueSignal().length > 0 &&
        !this.errorSignal() &&
        this.auth.session() &&
        this.network.connected()
      ) {
        void this.flush();
      }
    });

    return this.flushPromise;
  }

  private async flushInternal(): Promise<void> {
    if (!this.network.connected()) {
      return;
    }

    if (this.queueSignal().length === 0) {
      return;
    }

    this.syncingSignal.set(true);
    this.errorSignal.set(null);

    try {
      await this.auth.initialize();
      if (!this.auth.session()) {
        return;
      }

      let synced = 0;

      while (this.queueSignal().length > 0) {
        const operation = this.queueSignal()[0];
        if (!operation) {
          break;
        }

        try {
          await this.execute(operation);
          this.removeOperation(operation.id);
          synced += 1;
        } catch (error) {
          if (isNetworkError(error)) {
            throw error;
          }

          // Permanent errors (validation, removed permission) must not block
          // the rest of the queue; surface them in the sync status.
          this.removeOperation(operation.id);
          this.errorSignal.set(errorMessage(error));
        }

        await this.persistQueue();
      }

      if (synced > 0) {
        const now = new Date().toISOString();
        this.lastSyncedSignal.set(now);
        await Preferences.set({ key: LAST_SYNC_KEY, value: now });
      }
    } catch (error) {
      this.errorSignal.set(errorMessage(error));
    } finally {
      this.syncingSignal.set(false);
    }
  }

  private async execute(operation: QueuedOperation): Promise<void> {
    if (operation.operation === 'insert') {
      const { error } = await this.supabase.from(operation.table).insert(operation.payload);

      // A replay after a crash can hit the primary key; the row is already
      // there, so treat it as successfully applied.
      if (error && error.code !== '23505') {
        throw error;
      }
      return;
    }

    if (operation.operation === 'update') {
      const { error } = await this.supabase
        .from(operation.table)
        .update(operation.payload)
        .eq('id', operation.recordId);

      if (error) {
        throw error;
      }
      return;
    }

    const { error } = await this.supabase.from(operation.table).delete().eq('id', operation.recordId);

    if (error) {
      throw error;
    }
  }

  private removeOperation(id: string): void {
    this.queueSignal.update((queue) => queue.filter((item) => item.id !== id));
  }

  private persistQueue(): Promise<void> {
    this.persistChain = this.persistChain
      .then(() =>
        Preferences.set({
          key: QUEUE_KEY,
          value: JSON.stringify(this.queueSignal()),
        }),
      )
      .catch(() => undefined);

    return this.persistChain;
  }

  private parseQueue(value: string | null): QueuedOperation[] {
    if (!value) {
      return [];
    }

    try {
      const parsed = JSON.parse(value) as unknown;
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter(
        (item): item is QueuedOperation =>
          typeof item === 'object' &&
          item !== null &&
          'id' in item &&
          'table' in item &&
          'operation' in item &&
          'recordId' in item &&
          'payload' in item,
      );
    } catch {
      return [];
    }
  }

  private createId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}
