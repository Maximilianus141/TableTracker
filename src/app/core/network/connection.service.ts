import { computed, inject, Injectable, signal } from '@angular/core';

import { I18nService } from '../i18n/i18n.service';
import type { TranslationKey } from '../i18n/translations';
import { SupabaseService } from '../supabase/supabase.service';

import { NetworkService } from './network.service';

export type ConnectionStatus = 'checking' | 'online' | 'offline' | 'unreachable';

/**
 * Tracks device connectivity and whether the Supabase project is reachable.
 */
@Injectable({ providedIn: 'root' })
export class ConnectionService {
  private readonly supabase = inject(SupabaseService);
  private readonly i18n = inject(I18nService);
  private readonly network = inject(NetworkService);
  private readonly reachable = signal<boolean | null>(null);
  private readonly checking = signal(false);

  readonly online = this.network.connected;
  readonly status = computed<ConnectionStatus>(() => {
    if (!this.network.connected()) {
      return 'offline';
    }
    if (this.checking() || this.reachable() === null) {
      return 'checking';
    }
    return this.reachable() ? 'online' : 'unreachable';
  });
  readonly label = computed(() => this.i18n.t(`connection.${this.status()}` as TranslationKey));

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        void this.check();
      });
    }
  }

  async check(): Promise<void> {
    if (!this.network.connected()) {
      this.reachable.set(false);
      return;
    }

    this.checking.set(true);
    try {
      this.reachable.set(await this.supabase.ping());
    } finally {
      this.checking.set(false);
    }
  }
}
