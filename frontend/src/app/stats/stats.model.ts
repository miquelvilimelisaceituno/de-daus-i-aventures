import { EncounterType } from '../diary/encounter.model';
import { SessionStatus } from '../diary/session.model';

export interface Stats {
  sessionsByStatus: Record<SessionStatus, number>;
  encountersByType: Record<EncounterType, number>;
  encountersBySession: { number: number; title: string; count: number }[];
  topLocations: { id: string; name: string; count: number }[];
}

export interface StatsFilters {
  fromSession?: number;
  toSession?: number;
}