import { HttpErrorResponse } from '@angular/common/http';
import { Session } from '../diary/session.model';
import { CONNECTION_ERROR } from '../shared/http/api-error';
import { IDEAS_FALLBACK, ideasErrorMessage, isIdeasPath, nextScheduledSession } from './ideas-data';

const session = (number: number, status: Session['status'], startsAt: string): Session => ({
  id: `s${number}`,
  number,
  title: `Sessió ${number}`,
  summary: null,
  startsAt,
  endsAt: null,
  status,
});

const httpError = (status: number, error: unknown = null) =>
  new HttpErrorResponse({ status, error });

describe('nextScheduledSession', () => {
  it('is the scheduled session that starts first, even if it is in the past', () => {
    const sessions = [
      session(1, 'played', '2026-11-01T17:00:00Z'),
      session(3, 'scheduled', '2026-12-20T17:00:00Z'),
      session(2, 'scheduled', '2026-12-01T17:00:00Z'),
      session(4, 'cancelled', '2026-11-15T17:00:00Z'),
    ];

    expect(nextScheduledSession(sessions)?.number).toBe(2);
  });

  it('is undefined when nothing is scheduled', () => {
    expect(nextScheduledSession([session(1, 'played', '2026-11-01T17:00:00Z')])).toBeUndefined();
    expect(nextScheduledSession([])).toBeUndefined();
  });
});

describe('ideasErrorMessage', () => {
  it('shows the API message of a 502 and a 503', () => {
    expect(ideasErrorMessage(httpError(502, { error: 'No s’han pogut generar les idees.' }))).toBe(
      'No s’han pogut generar les idees.',
    );
    expect(ideasErrorMessage(httpError(503, { error: 'La IA no està configurada' }))).toBe(
      'La IA no està configurada',
    );
  });

  it('shows the API message of a 409 and a 429, and the field error of a 400', () => {
    expect(ideasErrorMessage(httpError(429, { error: 'Has demanat massa idees.' }))).toBe(
      'Has demanat massa idees.',
    );
    expect(ideasErrorMessage(httpError(409, { error: 'Ja s’estan generant idees.' }))).toBe(
      'Ja s’estan generant idees.',
    );
    expect(
      ideasErrorMessage(
        httpError(400, {
          error: 'Dades no vàlides',
          fields: { focus: ['Massa llarg'] },
          general: [],
        }),
      ),
    ).toBe('Massa llarg');
  });

  it('falls back on other errors and explains a lost connection', () => {
    expect(ideasErrorMessage(httpError(500, { error: 'Error intern del servidor' }))).toBe(
      IDEAS_FALLBACK,
    );
    expect(ideasErrorMessage(httpError(502, 'Bad Gateway'))).toBe(IDEAS_FALLBACK);
    expect(ideasErrorMessage(new Error('boom'))).toBe(IDEAS_FALLBACK);
    expect(ideasErrorMessage(httpError(0))).toBe(CONNECTION_ERROR);
  });
});

describe('isIdeasPath', () => {
  it('recognises the ideas page of any campaign', () => {
    expect(isIdeasPath('/c/c1/idees')).toBe(true);
    expect(isIdeasPath('/c/c1/idees?x=1')).toBe(true);
  });

  it('does not match the other pages', () => {
    expect(isIdeasPath('/c/c1')).toBe(false);
    expect(isIdeasPath('/c/c1/mapa')).toBe(false);
    expect(isIdeasPath('/c/c1/compendi/idees')).toBe(false);
    expect(isIdeasPath('/c/c1/ideesx')).toBe(false);
  });
});
