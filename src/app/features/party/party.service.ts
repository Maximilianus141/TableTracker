import { computed, inject, Injectable, signal } from '@angular/core';
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { AuthService } from '../../core/auth/auth.service';
import { errorMessage, isNetworkError } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import type { Character, Party, PartyMemberWithProfile, PartyRole } from '../../core/models';
import { NetworkService } from '../../core/network/network.service';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { SupabaseService } from '../../core/supabase/supabase.service';
import type { PartySnapshot } from '../../core/sync/offline-cache.service';
import { OfflineCacheService } from '../../core/sync/offline-cache.service';
import { SyncService } from '../../core/sync/sync.service';

const ACTIVE_PARTY_KEY = 'tabletrack.activePartyId';
const LOCAL_WRITE_GRACE_MS = 5_000;

interface MembershipRow {
  party_id: string;
  role: PartyRole;
  parties: Party | null;
}

/**
 * Loads the user's active party and all data that belongs to it. A user can be
 * a member of several parties; the last used one is kept in local storage.
 */
@Injectable({ providedIn: 'root' })
export class PartyService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly cache = inject(OfflineCacheService);
  private readonly sync = inject(SyncService);
  private readonly notifications = inject(NotificationsService);
  private readonly network = inject(NetworkService);

  private readonly partySignal = signal<Party | null>(null);
  private readonly membersSignal = signal<PartyMemberWithProfile[]>([]);
  private readonly charactersSignal = signal<Character[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private loadPromise: Promise<void> | null = null;
  private channel: RealtimeChannel | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private watchedPartyId: string | null = null;
  private lastLocalCharacterWriteAt = 0;
  private readonly localCharacterWrites = new Map<string, number>();

  private readonly visibilityHandler = (): void => {
    if (document.visibilityState === 'visible') {
      void this.poll();
    }
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        void this.handleOnline();
      });
    }
  }

  readonly party = this.partySignal.asReadonly();
  readonly members = this.membersSignal.asReadonly();
  readonly characters = this.charactersSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly currentUserId = computed(() => this.auth.session()?.user.id ?? null);
  readonly isOwner = computed(() => {
    const userId = this.currentUserId();
    return userId !== null && this.party()?.owner_id === userId;
  });
  readonly myCharacters = computed(() => {
    const userId = this.currentUserId();
    return userId === null ? [] : this.characters().filter((character) => character.owner_id === userId);
  });
  readonly myCharacter = computed(() => this.myCharacters()[0] ?? null);
  readonly memberCountLabel = computed(() => {
    const count = this.members().length;
    return this.i18n.t(count === 1 ? 'party.members.one' : 'party.members.other', { count });
  });

  load(force = false): Promise<void> {
    if (force) {
      this.loadPromise = null;
    }
    this.loadPromise ??= this.loadInternal();
    return this.loadPromise;
  }

  async createParty(name: string): Promise<Party> {
    const partyName = name.trim();
    if (!partyName) {
      throw new Error('errors.partyNameRequired');
    }

    await this.auth.initialize();

    const { data, error } = await this.supabase.rpc('create_party', {
      p_name: partyName,
    });

    if (error) {
      throw error;
    }

    const party: Party | null = Array.isArray(data) ? (data[0] as Party) : (data as Party);
    if (!party) {
      throw new Error('errors.partyCreate');
    }

    this.setActivePartyId(party.id);
    await this.load(true);
    return party;
  }

  async joinParty(code: string): Promise<Party> {
    const inviteCode = code.trim();
    if (!inviteCode) {
      throw new Error('errors.invalidInviteCode');
    }

    await this.auth.initialize();

    const { data, error } = await this.supabase.rpc('join_party', {
      p_code: inviteCode,
    });

    if (error) {
      throw error;
    }

    const party: Party | null = Array.isArray(data) ? (data[0] as Party) : (data as Party);
    if (!party) {
      throw new Error('errors.partyJoin');
    }

    this.setActivePartyId(party.id);
    await this.load(true);
    return party;
  }

  async leaveParty(): Promise<void> {
    await this.auth.initialize();
    const party = this.partySignal();
    const userId = this.currentUserId();
    if (!party || !userId) {
      return;
    }

    // The RPC reassigns characters (and party ownership) before removing the
    // membership, so nobody is left with orphaned characters.
    const { error } = await this.supabase.rpc('leave_party', { p_party: party.id });

    if (error) {
      throw error;
    }

    await this.cache.clearParty(party.id);
    this.removeActivePartyId();
    await this.load(true);
  }

  async refreshCharacters(): Promise<void> {
    const party = this.partySignal();
    if (!party) {
      return;
    }

    if (this.network.connected()) {
      await this.sync.flush();
    }

    if (this.sync.pendingCount() > 0) {
      return;
    }

    if (Date.now() - this.lastLocalCharacterWriteAt < LOCAL_WRITE_GRACE_MS) {
      return;
    }

    const { data, error } = await this.supabase
      .from('characters')
      .select('*')
      .eq('party_id', party.id)
      .order('name')
      .returns<Character[]>();

    if (error) {
      throw error;
    }

    const previous = this.charactersSignal();
    const next = data ?? [];
    this.charactersSignal.set(next);
    for (const character of next) {
      this.notifyHpChange(previous.find((item) => item.id === character.id) ?? null, character);
    }
    void this.cacheCurrent();
  }

  async cacheCurrent(): Promise<void> {
    const party = this.partySignal();
    if (!party) {
      return;
    }

    await this.cache.saveParty({
      party,
      members: this.membersSignal(),
      characters: this.charactersSignal(),
      cachedAt: new Date().toISOString(),
    });
  }

  upsertLocalCharacter(character: Character): void {
    this.markLocalCharacterWrite(character.id);
    const previous = this.charactersSignal().find((item) => item.id === character.id) ?? null;

    this.charactersSignal.update((characters) => {
      const exists = characters.some((item) => item.id === character.id);
      const next = exists
        ? characters.map((item) => (item.id === character.id ? character : item))
        : [...characters, character];

      return next.sort((left, right) => left.name.localeCompare(right.name));
    });

    this.notifyHpChange(previous, character);
  }

  removeLocalCharacter(id: string): void {
    this.markLocalCharacterWrite(id);
    this.charactersSignal.update((characters) => characters.filter((character) => character.id !== id));
  }

  private markLocalCharacterWrite(id: string): void {
    const now = Date.now();
    this.lastLocalCharacterWriteAt = now;
    this.localCharacterWrites.set(id, now);
  }

  private notifyHpChange(previous: Character | null, current: Character): void {
    void this.notifications.handleCharacterChange(previous, current);
  }

  private isLocalCharacterWriteRecent(id: string): boolean {
    return (
      this.sync.pendingCharacterIds().has(id) ||
      Date.now() - (this.localCharacterWrites.get(id) ?? 0) < LOCAL_WRITE_GRACE_MS
    );
  }

  private async handleOnline(): Promise<void> {
    await this.sync.flush();

    if (this.getActivePartyId() || this.partySignal()) {
      this.loadPromise = null;
      await this.load(true);
    }
  }

  private async loadCachedParty(): Promise<boolean> {
    const partyId = this.partySignal()?.id ?? this.getActivePartyId();
    if (!partyId) {
      return false;
    }

    const snapshot = await this.cache.getParty(partyId);
    if (!snapshot) {
      return false;
    }

    this.applySnapshot(snapshot);
    return true;
  }

  private applySnapshot(snapshot: PartySnapshot): void {
    this.partySignal.set(snapshot.party);
    this.membersSignal.set(snapshot.members);
    this.charactersSignal.set(snapshot.characters);
  }

  private async loadInternal(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    let hasCache = false;

    try {
      await this.auth.initialize();
      hasCache = await this.loadCachedParty();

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

      const userId = this.currentUserId();
      if (!userId) {
        if (!hasCache) {
          this.clear();
        }
        return;
      }

      const memberships = await this.supabase
        .from('party_members')
        .select('party_id, role, parties(*)')
        .eq('user_id', userId)
        .returns<MembershipRow[]>();

      if (memberships.error) {
        throw memberships.error;
      }

      const rows = memberships.data ?? [];
      if (rows.length === 0) {
        const cachedId = this.partySignal()?.id ?? this.getActivePartyId();
        if (cachedId) {
          await this.cache.clearParty(cachedId);
        }
        this.removeActivePartyId();
        this.clear();
        return;
      }

      const storedId = this.getActivePartyId();
      const active = rows.find((row) => row.party_id === storedId) ?? rows[0];
      const party = active.parties;
      if (!party) {
        this.clear();
        return;
      }

      this.setActivePartyId(party.id);

      const members = await this.supabase
        .from('party_members')
        .select('*, profile:profiles(*)')
        .eq('party_id', party.id)
        .returns<PartyMemberWithProfile[]>();

      if (members.error) {
        throw members.error;
      }

      const characters = await this.supabase
        .from('characters')
        .select('*')
        .eq('party_id', party.id)
        .order('name')
        .returns<Character[]>();

      if (characters.error) {
        throw characters.error;
      }

      this.partySignal.set(party);
      this.membersSignal.set(members.data ?? []);
      const previous = this.charactersSignal();
      const next = characters.data ?? [];
      this.charactersSignal.set(next);
      for (const character of next) {
        this.notifyHpChange(previous.find((item) => item.id === character.id) ?? null, character);
      }
      await this.cacheCurrent();
      this.startWatching(party.id);
    } catch (error) {
      if (hasCache && isNetworkError(error)) {
        return;
      }

      this.errorSignal.set(errorMessage(error));
      if (!hasCache) {
        this.clear();
      }
    } finally {
      this.loadingSignal.set(false);
    }
  }

  private clear(): void {
    this.stopWatching();
    this.partySignal.set(null);
    this.membersSignal.set([]);
    this.charactersSignal.set([]);
  }

  private startWatching(partyId: string): void {
    if (this.watchedPartyId === partyId) {
      return;
    }

    this.stopWatching();
    this.watchedPartyId = partyId;

    const session = this.auth.session();
    if (session?.access_token) {
      void this.supabase.realtime.setAuth(session.access_token);
    }

    this.channel = this.supabase
      .channel(`party:${partyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'characters',
          filter: `party_id=eq.${partyId}`,
        },
        (payload) => this.applyCharacterChange(payload as RealtimePostgresChangesPayload<Character>),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'party_members',
          filter: `party_id=eq.${partyId}`,
        },
        () => {
          void this.refreshMembers().catch(() => undefined);
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'parties',
          filter: `id=eq.${partyId}`,
        },
        (payload) => {
          const updated = payload.new as Party | null;
          if (updated?.id) {
            this.partySignal.set(updated);
            void this.cacheCurrent();
          }
        },
      )
      .subscribe();

    this.pollTimer = setInterval(() => {
      void this.poll();
    }, 15_000);

    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  private stopWatching(): void {
    if (this.channel) {
      void this.supabase.removeChannel(this.channel);
      this.channel = null;
    }

    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }

    this.watchedPartyId = null;
  }

  private applyCharacterChange(payload: RealtimePostgresChangesPayload<Character>): void {
    const changedId =
      payload.eventType === 'DELETE' ? (payload.old as Partial<Character>).id : (payload.new as Partial<Character>)?.id;

    // While a local write for this character is still queued (or was just
    // written), the optimistic value wins. Otherwise delayed server echoes of
    // intermediate queued values would make HP jump.
    if (changedId && this.isLocalCharacterWriteRecent(changedId)) {
      return;
    }

    if (payload.eventType === 'DELETE') {
      const id = (payload.old as Partial<Character>).id;
      if (id) {
        this.charactersSignal.update((characters) => characters.filter((character) => character.id !== id));
        void this.cacheCurrent();
      }
      return;
    }

    const character = payload.new as Character;
    if (!character?.id) {
      return;
    }

    const previous = this.charactersSignal().find((item) => item.id === character.id) ?? null;

    this.charactersSignal.update((characters) => {
      const exists = characters.some((item) => item.id === character.id);
      const next = exists
        ? characters.map((item) => (item.id === character.id ? character : item))
        : [...characters, character];

      return next.sort((a, b) => a.name.localeCompare(b.name));
    });
    this.notifyHpChange(previous, character);
    void this.cacheCurrent();
  }

  private async refreshMembers(): Promise<void> {
    const party = this.partySignal();
    if (!party) {
      return;
    }

    const { data, error } = await this.supabase
      .from('party_members')
      .select('*, profile:profiles(*)')
      .eq('party_id', party.id)
      .returns<PartyMemberWithProfile[]>();

    if (error) {
      throw error;
    }

    const members = data ?? [];
    this.membersSignal.set(members);
    void this.cacheCurrent();

    const userId = this.currentUserId();
    if (userId && !members.some((member) => member.user_id === userId)) {
      // Removed from the party elsewhere: drop it and fall back to another one.
      this.removeActivePartyId();
      this.loadPromise = null;
      await this.load(true);
    }
  }

  private async poll(): Promise<void> {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }

    if (!this.network.connected()) {
      return;
    }

    if (!this.partySignal()) {
      return;
    }

    try {
      await Promise.all([this.refreshMembers(), this.refreshCharacters()]);
    } catch {
      // Transient network errors: the next poll or realtime event retries.
    }
  }

  private getActivePartyId(): string | null {
    try {
      return localStorage.getItem(ACTIVE_PARTY_KEY);
    } catch {
      return null;
    }
  }

  private setActivePartyId(id: string): void {
    try {
      localStorage.setItem(ACTIVE_PARTY_KEY, id);
    } catch {
      // Storage can be unavailable in private modes; the first party is used.
    }
  }

  private removeActivePartyId(): void {
    try {
      localStorage.removeItem(ACTIVE_PARTY_KEY);
    } catch {
      // Ignore; the next load falls back to the first membership.
    }
  }
}
