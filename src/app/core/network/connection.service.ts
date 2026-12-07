import { computed, inject, Injectable, signal } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';

export type ConnectionStatus = 'checking' | 'online' | 'offline' | 'unreachable';

/**
 * Tracks browser connectivity and whether the Supabase project is reachable.
 * The Capacitor Network plugin replaces the browser events in M5.
 */
@Injectable({ providedIn: 'root' })
export class ConnectionService {
  private readonly supabase = inject(SupabaseService);
  private readonly browserOnline = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  private readonly reachable = signal<boolean | null>(null);
  private readonly checking = signal(false);

  readonly online = this.browserOnline.asReadonly();
  readonly status = computed<ConnectionStatus>(() => {
    if (!this.browserOnline()) {
      return 'offline';
    }
    if (this.checking() || this.reachable() === null) {
      return 'checking';
    }
    return this.reachable() ? 'online' : 'unreachable';
  });
  readonly label = computed(() => {
    switch (this.status()) {
      case 'online':
        return 'Verbunden';
      case 'offline':
        return 'Offline';
      case 'unreachable':
        return 'Nicht erreichbar';
      default:
        return 'Verbinde …';
    }
  });

  constructor() {
    if (typeof window === 'undefined') {
      return;
    }

    window.addEventListener('online', () => {
      this.browserOnline.set(true);
      void this.check();
    });
    window.addEventListener('offline', () => {
      this.browserOnline.set(false);
      this.reachable.set(false);
    });
  }

  async check(): Promise<void> {
    if (!this.browserOnline()) {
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
