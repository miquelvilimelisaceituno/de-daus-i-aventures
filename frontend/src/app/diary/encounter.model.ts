// Formes de les respostes de /api/campaigns/:cid/encounters (backend/src/views/encounter.view.ts).

import { EntityType } from '../compendium/entity.model';

export type EncounterType = 'combat' | 'social' | 'exploration' | 'discovery';
export type EncounterStatus = 'planned' | 'played';

/** Com es mostra cada tipus i estat a la interfície. */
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

/** Una entitat dins d'un encontre (el lloc o un participant). */
export interface EncounterEntity {
  id: string;
  type: EntityType;
  name: string;
  /** Data ISO; els encontres antics continuen mostrant les arxivades (HU-35). */
  archivedAt: string | null;
  /** Només arriba al màster: al jugador, les secretes ni tan sols li arriben. */
  isSecret?: boolean;
}

/** Un encontre d'una sessió. El jugador només rep els jugats. */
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

/** Cos de POST (crear) i de PATCH (editar). participantIds substitueix la llista sencera. */
export interface EncounterData {
  sessionId: string;
  title: string;
  type: EncounterType;
  description: string | null;
  status: EncounterStatus;
  locationId: string | null;
  participantIds: string[];
}

/** Filtres de la llista (GET .../encounters?…, HU-24). status: només el màster. */
export interface EncounterFilters {
  sessionId?: string;
  type?: EncounterType;
  locationId?: string;
  participantId?: string;
  status?: EncounterStatus;
}