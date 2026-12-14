import { EntityType } from '../compendium/entity.model';

export type EncounterType = 'combat' | 'social' | 'exploration' | 'discovery';
export type EncounterStatus = 'planned' | 'played';

export const ENCOUNTER_TYPE_LABELS: Record<EncounterType, string> = {
  combat: 'Combat',
  social: 'Social',
  exploration: 'Exploració',
  discovery: 'Descobriment',
};
export const ENCOUNTER_TYPES = Object.keys(ENCOUNTER_TYPE_LABELS) as EncounterType[];

export const ENCOUNTER_STATUS_LABELS: Record<EncounterStatus, string> = {
  planned: 'Planificat',
  played: 'Jugat',
};

export interface EncounterEntity {
  id: string;
  type: EntityType;
  name: string;
  archivedAt: string | null;
  isSecret?: boolean;
}

export interface Encounter {
  id: string;
  sessionId: string;
  session: { number: number; title: string };
  position: number;
  title: string;
  type: EncounterType;
  description: string | null;
  status: EncounterStatus;
  location: EncounterEntity | null;
  participants: EncounterEntity[];
}

export interface EncounterData {
  sessionId: string;
  title: string;
  type: EncounterType;
  description: string | null;
  status: EncounterStatus;
  locationId: string | null;
  participantIds: string[];
}

export interface EncounterFilters {
  sessionId?: string;
  type?: EncounterType;
  locationId?: string;
  participantId?: string;
  status?: EncounterStatus;
}