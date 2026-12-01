// Formes de les respostes de /api/campaigns/:cid/sessions (backend/src/views/session.view.ts).

export type SessionStatus = 'scheduled' | 'played' | 'cancelled';

/** Com es mostra cada estat a la interfície. */
export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  scheduled: 'Programada',
  played: 'Jugada',
  cancelled: 'Cancel·lada',
};

/** Una sessió de joc. Les dates són ISO en UTC (D29). */
export interface Session {
  id: string;
  number: number;
  title: string;
  summary: string | null;
  startsAt: string;
  endsAt: string | null;
  status: SessionStatus;
}

/** Cos de POST (crear) i de PATCH (editar). Sense número, l'API posa el següent. */
export interface SessionData {
  number?: number;
  title: string;
  summary: string | null;
  startsAt: string;
  endsAt: string | null;
}

/** Filtres de la llista (GET .../sessions?status=&from=&to=). */
export interface SessionFilters {
  status?: SessionStatus;
  from?: string;
  to?: string;
}