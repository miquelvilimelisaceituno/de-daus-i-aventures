import { Session } from '../diary/session.model';
import { filterSessions, movedDates, sessionToEvent } from './calendar-events';

function session(overrides: Partial<Session> = {}): Session {
  return {
    id: 's1',
    number: 12,
    title: 'Emboscada al pont',
    summary: null,
    startsAt: '2026-12-12T17:00:00.000Z',
    endsAt: '2026-12-12T21:00:00.000Z',
    status: 'scheduled',
    ...overrides,
  };
}

describe('sessionToEvent', () => {
  it('uses the number and title, and the dates of the session', () => {
    expect(sessionToEvent(session(), true)).toMatchObject({
      id: 's1',
      title: '12. Emboscada al pont',
      start: '2026-12-12T17:00:00.000Z',
      end: '2026-12-12T21:00:00.000Z',
    });
  });

  it('has no end when the session has none', () => {
    expect(sessionToEvent(session({ endsAt: null }), true).end).toBeUndefined();
  });

  it('adds a class with the status', () => {
    expect(sessionToEvent(session({ status: 'cancelled' }), false).className).toBe('sessio sessio-cancelled');
  });

  it('lets only the master drag a scheduled session', () => {
    expect(sessionToEvent(session(), true).startEditable).toBe(true);
    expect(sessionToEvent(session(), false).startEditable).toBe(false);
  });

  it('does not let the master drag a played or cancelled session', () => {
    expect(sessionToEvent(session({ status: 'played' }), true).startEditable).toBe(false);
    expect(sessionToEvent(session({ status: 'cancelled' }), true).startEditable).toBe(false);
  });

  it('never lets the duration change', () => {
    expect(sessionToEvent(session(), true).durationEditable).toBe(false);
  });
});

describe('movedDates', () => {
  it('sends the new start and end as ISO dates', () => {
    const start = new Date(2026, 11, 19, 18, 0);
    const end = new Date(2026, 11, 19, 22, 0);

    expect(movedDates(start, end)).toEqual({ startsAt: start.toISOString(), endsAt: end.toISOString() });
  });

  it('keeps the end empty when the session has none', () => {
    expect(movedDates(new Date(2026, 11, 19, 18, 0), null).endsAt).toBeNull();
  });
});

describe('filterSessions', () => {
  const sessions = [
    session({ id: 'a', status: 'scheduled' }),
    session({ id: 'b', status: 'played' }),
    session({ id: 'c', status: 'cancelled' }),
  ];

  it('keeps only the checked statuses', () => {
    expect(filterSessions(sessions, new Set(['scheduled', 'cancelled'])).map((s) => s.id)).toEqual(['a', 'c']);
  });

  it('keeps nothing when no status is checked', () => {
    expect(filterSessions(sessions, new Set())).toEqual([]);
  });
});
