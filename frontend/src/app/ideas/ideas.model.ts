// Forma de la resposta de POST /api/campaigns/:cid/ideas (backend/src/services/ideas.service.ts, F7).
import { EncounterType } from '../diary/encounter.model';

/** Una llavor per a la propera sessió (HU-70). */
export interface Idea {
  type: EncounterType;
  title: string;
  seed: string;
  /** `id` si el nom és una entitat del compendi (es pot enllaçar), si no `null`. */
  entities: { name: string; id: string | null }[];
}