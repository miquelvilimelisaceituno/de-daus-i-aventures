import { EventInput } from '@fullcalendar/angular';
import { Session, SessionData, SessionStatus } from '../diary/session.model';

/**
 * Una sessió com a esdeveniment del calendari (HU-53). Només el màster pot arrossegar-la,
 * i només si és programada: una jugada o una cancel·lada ja és història (HU-54).
 */
export function sessionToEvent(session: Session, isMaster: boolean): EventInput {
  return {
    id: session.id,
    title: `${session.number}. ${session.title}`,
    start: session.startsAt,
    end: session.endsAt ?? undefined,
    className: `sessio sessio-${session.status}`,
    startEditable: isMaster && session.status === 'scheduled',
    durationEditable: false,
  };
}

/**
 * Les dates noves d'una sessió arrossegada, per al PATCH. FullCalendar ja ha desplaçat
 * l'inici i la fi els mateixos dies, mantenint l'hora de Madrid (també si hi ha canvi d'hora).
 */
export function movedDates(start: Date, end: Date | null): Pick<SessionData, 'startsAt' | 'endsAt'> {
  return { startsAt: start.toISOString(), endsAt: end ? end.toISOString() : null };
}

/** Les sessions dels estats marcats als filtres (HU-53). */
export function filterSessions(sessions: Session[], statuses: ReadonlySet<SessionStatus>): Session[] {
  return sessions.filter((session) => statuses.has(session.status));
}