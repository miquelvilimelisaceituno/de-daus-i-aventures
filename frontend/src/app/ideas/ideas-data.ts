import { HttpErrorResponse } from '@angular/common/http';
import { EncounterType } from '../diary/encounter.model';
import { Session } from '../diary/session.model';
import { apiErrorMessage } from '../shared/http/api-error';

export const FOCUS_MAX = 300;
export const SLOW_AFTER_MS = 15_000;

export const IDEAS_FALLBACK =
  "No s'han pogut generar les idees. Torna-ho a provar d'aquí a una estona.";

export const IDEA_TYPE_COLORS: Record<EncounterType, string> = {
  combat: 'var(--c-combat)',
  social: 'var(--c-social)',
  exploration: 'var(--c-exploracio)',
  discovery: 'var(--c-descobriment)',
};

export function nextScheduledSession(sessions: Session[]): Session | undefined {
  return sessions
    .filter((s) => s.status === 'scheduled')
    .reduce<Session | undefined>(
      (first, s) => (!first || s.startsAt < first.startsAt ? s : first),
      undefined,
    );
}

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

export function isIdeasPath(url: string): boolean {
  return /^\/c\/[^/]+\/idees(?:[/?#]|$)/.test(url);
}