export type SessionStatus = 'scheduled' | 'played' | 'cancelled';

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  scheduled: 'Programada',
  played: 'Jugada',
  cancelled: 'Cancel·lada',
};

export interface Session {
  id: string;
  number: number;
  title: string;
  summary: string | null;
  startsAt: string;
  endsAt: string | null;
  status: SessionStatus;
}

export interface SessionData {
  number?: number;
  title: string;
  summary: string | null;
  startsAt: string;
  endsAt: string | null;
}

export interface SessionFilters {
  status?: SessionStatus;
  from?: string;
  to?: string;
}