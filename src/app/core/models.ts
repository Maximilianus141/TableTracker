export interface Profile {
  id: string;
  display_name: string;
  created_at: string;
}

export interface Party {
  id: string;
  name: string;
  invite_code: string;
  owner_id: string;
  created_at: string;
}

export type PartyRole = 'player' | 'gm';

export interface PartyMember {
  id: string;
  party_id: string;
  user_id: string;
  role: PartyRole;
  joined_at: string;
}

export interface PartyMemberWithProfile extends PartyMember {
  profile: Profile | null;
}

export interface Character {
  id: string;
  party_id: string;
  owner_id: string;
  name: string;
  class: string | null;
  level: number;
  max_hp: number;
  current_hp: number;
  temp_hp: number;
  armor_class: number | null;
  portrait_url: string | null;
  notes: string | null;
  updated_at: string;
  created_at: string;
}

export interface CharacterInput {
  name: string;
  class: string | null;
  level: number;
  max_hp: number;
  current_hp: number;
  temp_hp: number;
  armor_class: number | null;
  notes: string | null;
}

export const INVENTORY_CATEGORIES = ['Waffe', 'Rüstung', 'Trank', 'Ausrüstung', 'Verbrauch', 'Sonstiges'] as const;

export type InventoryCategory = (typeof INVENTORY_CATEGORIES)[number];

export interface InventoryItem {
  id: string;
  character_id: string;
  name: string;
  category: InventoryCategory;
  icon: string | null;
  quantity: number;
  description: string | null;
  equipped: boolean;
  updated_at: string;
  created_at: string;
}

export interface InventoryInput {
  name: string;
  category: InventoryCategory;
  icon: string | null;
  quantity: number;
  description: string | null;
  equipped: boolean;
}

export interface DiceRoll {
  id: string;
  party_id: string;
  character_id: string | null;
  expression: string;
  result: number;
  created_at: string;
}
