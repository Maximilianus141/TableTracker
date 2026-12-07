import { computed, inject, Injectable, signal } from '@angular/core';
import type { Session } from '@supabase/supabase-js';

import { SupabaseService } from '../supabase/supabase.service';

export type AuthStatus = 'idle' | 'connecting' | 'ready' | 'error';

/**
 * Ensures the app has a Supabase session. Decision D01 uses anonymous auth, so
 * there is no login screen; the user identity is created by Supabase.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly sessionSignal = signal<Session | null>(null);
  private readonly statusSignal = signal<AuthStatus>('idle');
  private readonly errorSignal = signal<string | null>(null);
  private initialization: Promise<void> | null = null;

  readonly session = this.sessionSignal.asReadonly();
  readonly status = this.statusSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);

  initialize(): Promise<void> {
    this.initialization ??= this.ensureSession();
    return this.initialization;
  }

  async retry(): Promise<void> {
    this.initialization = null;
    this.errorSignal.set(null);
    await this.initialize();
  }

  private async ensureSession(): Promise<void> {
    this.statusSignal.set('connecting');

    try {
      const existing = await this.supabase.auth.getSession();
      if (existing.error) {
        throw existing.error;
      }

      if (existing.data.session) {
        this.sessionSignal.set(existing.data.session);
        this.statusSignal.set('ready');
        return;
      }

      const anonymous = await this.supabase.auth.signInAnonymously();
      if (anonymous.error) {
        throw anonymous.error;
      }

      if (!anonymous.data.session) {
        throw new Error('Supabase hat keine Sitzung zurückgegeben.');
      }

      this.sessionSignal.set(anonymous.data.session);
      this.statusSignal.set('ready');
    } catch (error) {
      this.errorSignal.set(this.describe(error));
      this.statusSignal.set('error');
    }
  }

  private describe(error: unknown): string {
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : 'Unbekannter Fehler bei der Anmeldung.';

    if (message.includes('Anonymous sign-ins are disabled')) {
      return 'Anonyme Anmeldung ist im Supabase-Projekt deaktiviert.';
    }

    return message;
  }
}
