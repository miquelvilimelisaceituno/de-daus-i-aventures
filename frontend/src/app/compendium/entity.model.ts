export type EntityType = 'npc' | 'location' | 'faction';

export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  npc: 'PNJ',
  location: 'Localització',
  faction: 'Facció',
};
export const ENTITY_TYPE_PLURALS: Record<EntityType, string> = {
  npc: 'PNJ',
  location: 'Localitzacions',
  faction: 'Faccions',
};
export const ENTITY_TYPES = Object.keys(ENTITY_TYPE_LABELS) as EntityType[];

export interface Entity {
  id: string;
  type: EntityType;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isSecret?: boolean;
  archivedAt: string | null;
  mapX?: number | null;
  mapY?: number | null;
}

export interface EntityFilters {
  type?: EntityType;
  q?: string;
  archived?: boolean;
}

export interface EntityData {
  type: EntityType;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isSecret: boolean;
  mapX?: number | null;
  mapY?: number | null;
}