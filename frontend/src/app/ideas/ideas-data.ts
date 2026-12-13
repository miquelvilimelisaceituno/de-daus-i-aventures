import { HttpErrorResponse } from '@angular/common/http';
import { EncounterType } from '../diary/encounter.model';
import { Session } from '../diary/session.model';
import { apiErrorMessage } from '../shared/http/api-error';

// Funcions pures de la pàgina d'idees (F7). Es proven sense Angular.

/** Com el backend (FOCUS_MAX_LENGTH): el «Què vols preparar?» té 300 caràcters com a màxim. */
export const FOCUS_MAX = 300;
/** Si Claude (o Render, que s'està despertant) tarda més, s'avisa que pot trigar (HU-72). */
export const SLOW_AFTER_MS = 15_000;

export const IDEAS_FALLBACK =
  "No s'han pogut generar les idees. Torna-ho a provar d'aquí a una estona.";

/** El color de cada tipus: els mateixos tokens que les estadístiques (Guia d'estil). */
export const IDEA_TYPE_COLORS: Record<EncounterType, string> = {
  combat: 'var(--c-combat)',
  social: 'var(--c-social)',
  exploration: 'var(--c-exploracio)',
  discovery: 'var(--c-descobriment)',
};

/** La propera sessió, com a l'inici: la programada que comença abans (encara que ja hagi passat l'hora). */
export function nextScheduledSession(sessions: Session[]): Session | undefined {
  return sessions
    .filter((s) => s.status === 'scheduled')
    .reduce<Session | undefined>(
      (first, s) => (!first || s.startsAt < first.startsAt ? s : first),
      undefined,
    );
}

/**
 * El missatge d'un error de POST .../ideas. A diferència d'apiErrorMessage, els 502 i 503 també
 * porten un missatge pensat per al màster («La IA no està configurada»…), i es mostra.
 */
export function ideasErrorMessage(error: unknown): string {
  if (
    error instanceof HttpErrorResponse &&
    (error.status === 502 || error.status === 503) &&
    typeof error.error?.error === 'string'
  ) {
    return error.error.error;
  }
  return apiErrorMessage(error, IDEAS_FALLBACK);
}

/** És la pàgina d'idees (/c/:id/idees)? Allà no cal la bombolla. */
export function isIdeasPath(url: string): boolean {
  return /^\/c\/[^/]+\/idees(?:[/?#]|$)/.test(url);
}