import { computed, inject, Injectable, signal } from '@angular/core';

import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/errors';
import type { Character, Party, PartyMemberWithProfile, PartyRole } from '../../core/models';
import { SupabaseService } from '../../core/supabase/supabase.service';

const ACTIVE_PARTY_KEY = 'tabletrack.activePartyId';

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

  private readonly partySignal = signal<Party | null>(null);
  private readonly membersSignal = signal<PartyMemberWithProfile[]>([]);
  private readonly charactersSignal = signal<Character[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private loadPromise: Promise<void> | null = null;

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
    return count === 1 ? '1 Mitglied' : `${count} Mitglieder`;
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
      throw new Error('party name required');
    }

    const { data, error } = await this.supabase.rpc('create_party', {
      p_name: partyName,
    });

    if (error) {
      throw error;
    }

    const party: Party | null = Array.isArray(data) ? (data[0] as Party) : (data as Party);
    if (!party) {
      throw new Error('Die Gruppe konnte nicht erstellt werden.');
    }

    this.setActivePartyId(party.id);
    await this.load(true);
    return party;
  }

  async joinParty(code: string): Promise<Party> {
    const inviteCode = code.trim();
    if (!inviteCode) {
      throw new Error('invalid invite code');
    }

    const { data, error } = await this.supabase.rpc('join_party', {
      p_code: inviteCode,
    });

    if (error) {
      throw error;
    }

    const party: Party | null = Array.isArray(data) ? (data[0] as Party) : (data as Party);
    if (!party) {
      throw new Error('Die Gruppe konnte nicht gefunden werden.');
    }

    this.setActivePartyId(party.id);
    await this.load(true);
    return party;
  }

  async leaveParty(): Promise<void> {
    const party = this.partySignal();
    const userId = this.currentUserId();
    if (!party || !userId) {
      return;
    }

    const { error } = await this.supabase.from('party_members').delete().eq('party_id', party.id).eq('user_id', userId);

    if (error) {
      throw error;
    }

    this.removeActivePartyId();
    await this.load(true);
  }

  async refreshCharacters(): Promise<void> {
    const party = this.partySignal();
    if (!party) {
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

    this.charactersSignal.set(data ?? []);
  }

  private async loadInternal(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      await this.auth.initialize();
      const userId = this.currentUserId();
      if (!userId) {
        this.clear();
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
      this.charactersSignal.set(characters.data ?? []);
    } catch (error) {
      this.errorSignal.set(errorMessage(error));
    } finally {
      this.loadingSignal.set(false);
    }
  }

  private clear(): void {
    this.partySignal.set(null);
    this.membersSignal.set([]);
    this.charactersSignal.set([]);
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
