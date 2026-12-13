// Forma de la resposta de GET /api/campaigns/:cid/stats (backend/src/services/stats.service.ts, F8).
import { EncounterType } from '../diary/encounter.model';
import { SessionStatus } from '../diary/session.model';

/** Els recomptes de les gràfiques. Només compten els encontres jugats, per a tothom (HU-80). */
export interface Stats {
  sessionsByStatus: Record<SessionStatus, number>;
  encountersByType: Record<EncounterType, number>;
  encountersBySession: { number: number; title: string; count: number }[];
  topLocations: { id: string; name: string; count: number }[];
}

/** L'interval de sessions (HU-81): ?fromSession=&toSession=, tots dos opcionals. */
export interface StatsFilters {
  fromSession?: number;
  toSession?: number;
}