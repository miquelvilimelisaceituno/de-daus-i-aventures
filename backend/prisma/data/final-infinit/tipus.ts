/**
 * Tipus de les dades d'«El final infinit» (script de dades reals).
 * Les entitats es referencien per una clau (p. ex. 'timaeus'), no per un id:
 * TypeScript comprova que la clau existeixi i que sigui del tipus correcte
 * (el lloc d'un encontre, una `location`; els participants, `npc` o `faction`; D30, D53).
 */
import type { ClauEntitat, ClauLloc, ClauParticipant } from './entitats';

export type TipusEntitat = 'npc' | 'location' | 'faction';

export interface EntitatSeed {
  readonly type: TipusEntitat;
  /** 1–80 caràcters (com l'API). */
  readonly name: string;
  /** Fins a 5000 caràcters. */
  readonly description: string;
  /** Nom del fitxer a `frontend/public/campanya/`, o `null`. */
  readonly image: string | null;
  /** Secreta per als jugadors (la resta, revelades). */
  readonly secret: boolean;
}

export type TipusEncontre = 'combat' | 'social' | 'exploration' | 'discovery';

export interface EncontreSeed {
  /** 1–120 caràcters. */
  readonly title: string;
  readonly type: TipusEncontre;
  /** Fins a 5000 caràcters. */
  readonly description: string;
  readonly location: ClauLloc | null;
  readonly participants: readonly ClauParticipant[];
  /** Per defecte `played`; només la sessió 42 en té de `planned`. */
  readonly status?: 'planned' | 'played';
}

export interface SessioSeed {
  readonly number: number;
  /** Data real (AAAA-MM-DD); l'hora és sempre 18:00–21:00 de Madrid. */
  readonly date: string;
  /** 1–120 caràcters. */
  readonly title: string;
  /** Comença pel dia in-game («Dia 5 · 8 de Misuthar, any 837.»). Fins a 5000 caràcters. */
  readonly summary: string;
  readonly status: 'played' | 'scheduled';
  readonly encounters: readonly EncontreSeed[];
}

/** Una campanya sencera: el que rep `carregaCampanya` (prisma/data/final-infinit/carrega.ts). */
export interface DadesCampanya {
  /** 3–60 caràcters. */
  readonly name: string;
  /** Fins a 2000 caràcters. */
  readonly description: string;
  readonly entitats: Partial<Record<ClauEntitat, EntitatSeed>>;
  readonly sessions: readonly SessioSeed[];
}
