import { inject, Injectable, signal } from '@angular/core';
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/errors';
import type { DiceRoll } from '../../core/models';
import { SupabaseService } from '../../core/supabase/supabase.service';

const HISTORY_LIMIT = 30;

/** Party-wide dice history, updated live through Supabase Realtime. */
@Injectable({ providedIn: 'root' })
export class DiceService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  private readonly historySignal = signal<DiceRoll[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private partyId: string | null = null;
  private channel: RealtimeChannel | null = null;
  private loadKey: string | null = null;
  private loadPromise: Promise<void> | null = null;

  readonly history = this.historySignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  load(partyId: string, force = false): Promise<void> {
    if (!force && this.loadKey === partyId && this.loadPromise) {
      return this.loadPromise;
    }

    this.partyId = partyId;
    this.loadKey = partyId;
    this.loadPromise = this.loadInternal(partyId);
    return this.loadPromise;
  }

  clear(): void {
    this.stopWatching();
    this.partyId = null;
    this.loadKey = null;
    this.loadPromise = null;
    this.historySignal.set([]);
    this.errorSignal.set(null);
    this.loadingSignal.set(false);
  }

  async save(expression: string, result: number, characterId: string | null): Promise<void> {
    if (!this.partyId) {
      throw new Error('errors.noParty');
    }

    const { data, error } = await this.supabase
      .from('dice_rolls')
      .insert({
        party_id: this.partyId,
        character_id: characterId,
        expression,
        result,
      })
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    this.prepend(data as DiceRoll);
  }

  private async loadInternal(partyId: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      await this.auth.initialize();

      const { data, error } = await this.supabase
        .from('dice_rolls')
        .select('*')
        .eq('party_id', partyId)
        .order('created_at', { ascending: false })
        .limit(HISTORY_LIMIT)
        .returns<DiceRoll[]>();

      if (error) {
        throw error;
      }

      this.historySignal.set(data ?? []);
      this.startWatching(partyId);
    } catch (error) {
      this.errorSignal.set(errorMessage(error));
    } finally {
      this.loadingSignal.set(false);
    }
  }

  private startWatching(partyId: string): void {
    this.stopWatching();

    const session = this.auth.session();
    if (session?.access_token) {
      void this.supabase.realtime.setAuth(session.access_token);
    }

    this.channel = this.supabase
      .channel(`dice:${partyId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'dice_rolls',
          filter: `party_id=eq.${partyId}`,
        },
        (payload) => {
          this.prepend((payload as RealtimePostgresChangesPayload<DiceRoll>).new as DiceRoll);
        },
      )
      .subscribe();
  }

  private stopWatching(): void {
    if (this.channel) {
      void this.supabase.removeChannel(this.channel);
      this.channel = null;
    }
  }

  private prepend(roll: DiceRoll): void {
    this.historySignal.update((history) => {
      if (history.some((item) => item.id === roll.id)) {
        return history;
      }

      return [roll, ...history]
        .sort((left, right) => right.created_at.localeCompare(left.created_at))
        .slice(0, HISTORY_LIMIT);
    });
  }
}
