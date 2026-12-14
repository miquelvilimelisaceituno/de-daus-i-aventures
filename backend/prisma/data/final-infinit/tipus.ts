import type { ClauEntitat, ClauLloc, ClauParticipant } from './entitats';

export type TipusEntitat = 'npc' | 'location' | 'faction';

export interface EntitatSeed {
  readonly type: TipusEntitat;
  readonly name: string;
  readonly description: string;
  readonly image: string | null;
  readonly secret: boolean;
}

export type TipusEncontre = 'combat' | 'social' | 'exploration' | 'discovery';

export interface EncontreSeed {
  readonly title: string;
  readonly type: TipusEncontre;
  readonly description: string;
  readonly location: ClauLloc | null;
  readonly participants: readonly ClauParticipant[];
  readonly status?: 'planned' | 'played';
}

export interface SessioSeed {
  readonly number: number;
  readonly date: string;
  readonly title: string;
  readonly summary: string;
  readonly status: 'played' | 'scheduled';
  readonly encounters: readonly EncontreSeed[];
}

export interface DadesCampanya {
  readonly name: string;
  readonly description: string;
  readonly entitats: Partial<Record<ClauEntitat, EntitatSeed>>;
  readonly sessions: readonly SessioSeed[];
}
