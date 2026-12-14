import { EventInput } from '@fullcalendar/angular';
import { Session, SessionData, SessionStatus } from '../diary/session.model';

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

export function movedDates(start: Date, end: Date | null): Pick<SessionData, 'startsAt' | 'endsAt'> {
  return { startsAt: start.toISOString(), endsAt: end ? end.toISOString() : null };
}

export function filterSessions(sessions: Session[], statuses: ReadonlySet<SessionStatus>): Session[] {
  return sessions.filter((session) => statuses.has(session.status));
}