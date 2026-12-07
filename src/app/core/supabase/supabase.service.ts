import { Injectable } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { environment } from '../../../environments/environment';

/**
 * Single Supabase client for the app.
 *
 * Anonymous sign-in keeps the session in local storage and refreshes it in the
 * background. `detectSessionInUrl` is disabled because the app is not an OAuth
 * redirect target.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient = createClient(environment.supabaseUrl, environment.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  /**
   * Checks that the project answers with the configured key. The auth settings
   * endpoint is public, so it also works before the first session exists.
   */
  async ping(): Promise<boolean> {
    try {
      const response = await fetch(`${environment.supabaseUrl}/auth/v1/settings`, {
        headers: { apikey: environment.supabaseAnonKey },
        signal: AbortSignal.timeout(8_000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
