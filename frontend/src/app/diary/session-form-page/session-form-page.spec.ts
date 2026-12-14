import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Session } from '../session.model';
import { SessionService } from '../session.service';
import { SessionFormPage, addHours } from './session-form-page';

// Dates construïdes amb l'hora local: els tests donen igual a la CI (UTC) que a Madrid.
const STARTS = new Date(2026, 10, 28, 18, 0);
const ENDS = new Date(2026, 10, 28, 22, 0);

const PONT: Session = {
  id: 's3',
  number: 3,
  title: 'El pont de Ponent',
  summary: 'Hi ha boira',
  startsAt: STARTS.toISOString(),
  endsAt: ENDS.toISOString(),
  status: 'scheduled',
};

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));
const httpError = (status: number, error = 'Error') => new HttpErrorResponse({ status, error: { error } });

describe('SessionFormPage', () => {
  type Mock = ReturnType<typeof vi.fn>;
  let service: { get: Mock; nextNumber: Mock; create: Mock; update: Mock };
  let navigate: ReturnType<typeof vi.spyOn>;

  async function render(
    sessionId?: string,
    {
      get = vi.fn().mockResolvedValue(PONT),
      nextNumber = vi.fn().mockResolvedValue(4),
      data = undefined as string | undefined,
    } = {},
  ) {
    service = {
      get,
      nextNumber,
      create: vi.fn().mockResolvedValue({ ...PONT, id: 's4' }),
      update: vi.fn().mockResolvedValue(PONT),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }) } },
        { provide: SessionService, useValue: service },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SessionFormPage);
    if (sessionId) fixture.componentRef.setInput('sessionId', sessionId);
    if (data) fixture.componentRef.setInput('data', data);
    await fixture.whenStable();
    await settle();
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => vi.restoreAllMocks());

  /** Els quatre app-field, per ordre: número, títol, inici i fi. */
  const inputs = (page: HTMLElement) => {
    const [number, title, startsAt, endsAt] = page.querySelectorAll<HTMLInputElement>('app-field input');
    return { number, title, startsAt, endsAt };
  };

  function fill(
    page: HTMLElement,
    values: { number?: string; title?: string; startsAt?: string; endsAt?: string; summary?: string },
  ) {
    const fields = inputs(page);
    for (const key of ['number', 'title', 'startsAt', 'endsAt'] as const) {
      const value = values[key];
      if (value === undefined) continue;
      fields[key].value = value;
      fields[key].dispatchEvent(new Event('input'));
    }
    if (values.summary !== undefined) {
      const textarea = page.querySelector('textarea')!;
      textarea.value = values.summary;
      textarea.dispatchEvent(new Event('input'));
    }
  }

  async function submit(fixture: { detectChanges(): void }, page: HTMLElement) {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
    fixture.detectChanges();
  }

  it('creating: proposes the next number and leaves the rest empty', async () => {
    const { page } = await render();

    expect(page.querySelector('h1')?.textContent).toBe('Nova sessió');
    expect(service.nextNumber).toHaveBeenCalledWith('c1');
    expect(inputs(page).number.value).toBe('4');
    expect(inputs(page).number.type).toBe('number');
    expect(inputs(page).startsAt.type).toBe('datetime-local');
    expect(inputs(page).title.value).toBe('');
    expect(service.get).not.toHaveBeenCalled();
  });

  it('creating: if the number cannot be proposed, the field is left empty', async () => {
    const { page } = await render(undefined, { nextNumber: vi.fn().mockRejectedValue(httpError(0)) });

    expect(inputs(page).number.value).toBe('');
    expect(page.querySelector('form')).not.toBeNull();
  });

  it('creating from a day of the calendar: proposes that day at 17:00 (HU-54)', async () => {
    const { page } = await render(undefined, { data: '2026-12-12' });

    expect(inputs(page).startsAt.value).toBe('2026-12-12T17:00');
    expect(inputs(page).endsAt.value).toBe('2026-12-12T20:00');
    expect(inputs(page).number.value).toBe('4');
  });

  it('proposes an end time 3 hours after the start, and follows the start while it is not changed by hand', async () => {
    const { fixture, page } = await render();
    fill(page, { startsAt: '2026-11-28T18:00' });
    await fixture.whenStable();
    expect(inputs(page).endsAt.value).toBe('2026-11-28T21:00');

    fill(page, { startsAt: '2026-11-28T19:30' });
    await fixture.whenStable();
    expect(inputs(page).endsAt.value).toBe('2026-11-28T22:30');

    fill(page, { endsAt: '2026-11-28T23:00' });
    fill(page, { startsAt: '2026-11-28T17:00' });
    await fixture.whenStable();
    expect(inputs(page).endsAt.value).toBe('2026-11-28T23:00');
  });

  it('creating: ignores a date that is not a day', async () => {
    const { page } = await render(undefined, { data: 'demà' });

    expect(inputs(page).startsAt.value).toBe('');
  });

  it('with an empty form, shows the errors and does not call the API', async () => {
    const { fixture, page } = await render();
    fill(page, { number: '' });

    await submit(fixture, page);

    expect(page.textContent).toContain('El número és obligatori');
    expect(page.textContent).toContain('El títol és obligatori');
    expect(page.textContent).toContain('La data i l’hora són obligatòries');
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects a number that is not between 1 and 9999 and a title with only spaces', async () => {
    const { fixture, page } = await render();
    fill(page, { number: '0', title: '   ', startsAt: '2026-11-28T18:00' });

    await submit(fixture, page);

    expect(page.textContent).toContain('Ha de ser un número d’1 a 9999');
    expect(page.textContent).toContain('El títol és obligatori');
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects an end time before the start time', async () => {
    const { fixture, page } = await render();
    fill(page, { title: 'Inici', startsAt: '2026-11-28T18:00', endsAt: '2026-11-28T17:00' });

    await submit(fixture, page);

    expect(page.textContent).toContain('L’hora de fi ha de ser posterior a la d’inici');
    expect(service.create).not.toHaveBeenCalled();
  });

  it('creates the session (trimmed, dates in UTC, empty fields as null) and goes to its page', async () => {
    const { fixture, page } = await render();
    fill(page, { title: '  El retorn ', startsAt: '2026-11-28T18:00', endsAt: '', summary: '   ' });

    await submit(fixture, page);

    expect(service.create).toHaveBeenCalledWith('c1', {
      number: 4,
      title: 'El retorn',
      startsAt: STARTS.toISOString(),
      endsAt: null,
      summary: null,
    });
    expect(navigate).toHaveBeenCalledWith(['..', 's4'], expect.objectContaining({ relativeTo: expect.anything() }));
  });

  it('editing: loads the session into the form', async () => {
    const { page } = await render('s3');

    expect(service.get).toHaveBeenCalledWith('c1', 's3');
    expect(service.nextNumber).not.toHaveBeenCalled();
    expect(page.querySelector('h1')?.textContent).toBe('Edita la sessió');
    const fields = inputs(page);
    expect(fields.number.value).toBe('3');
    expect(fields.title.value).toBe('El pont de Ponent');
    expect(fields.startsAt.value).toBe('2026-11-28T18:00');
    expect(fields.endsAt.value).toBe('2026-11-28T22:00');
    expect(page.querySelector('textarea')!.value).toBe('Hi ha boira');
  });

  it('editing: saves the changes and goes back to the session; an emptied end time is sent as null', async () => {
    const { fixture, page } = await render('s3');
    fill(page, { number: '5', endsAt: '' });

    await submit(fixture, page);

    expect(service.update).toHaveBeenCalledWith('c1', 's3', {
      number: 5,
      title: 'El pont de Ponent',
      startsAt: STARTS.toISOString(),
      endsAt: null,
      summary: 'Hi ha boira',
    });
    expect(navigate).toHaveBeenCalledWith(['..'], expect.objectContaining({ relativeTo: expect.anything() }));
  });

  it('editing: a session that does not exist shows a message instead of the form', async () => {
    const { page } = await render('s9', { get: vi.fn().mockRejectedValue(httpError(404)) });

    expect(page.querySelector('[role="alert"]')?.textContent).toBe('Aquesta sessió no existeix.');
    expect(page.querySelector('form')).toBeNull();
  });

  it('editing: other load errors show the generic message', async () => {
    const { page } = await render('s3', { get: vi.fn().mockRejectedValue(httpError(500)) });

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No s’ha pogut carregar la sessió');
  });

  it('shows the API message, such as a repeated number, and stays on the form', async () => {
    const { fixture, page } = await render();
    service.create.mockRejectedValue(httpError(409, 'Ja hi ha una sessió amb aquest número'));
    fill(page, { title: 'Inici', startsAt: '2026-11-28T18:00' });

    await submit(fixture, page);

    expect(page.querySelector('[role="alert"]')?.textContent).toBe('Ja hi ha una sessió amb aquest número');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('sends only one request when the form is submitted twice', async () => {
    const { fixture, page } = await render();
    let resolve!: (s: Session) => void;
    service.create.mockReturnValue(new Promise<Session>((r) => (resolve = r)));
    fill(page, { title: 'Inici', startsAt: '2026-11-28T18:00' });

    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    resolve({ ...PONT, id: 's4' });
    await settle();

    expect(service.create).toHaveBeenCalledTimes(1);
  });
});

describe('addHours', () => {
  it('adds hours to a local date and time, also past midnight', () => {
    expect(addHours('2026-12-12T17:00', 3)).toBe('2026-12-12T20:00');
    expect(addHours('2026-12-31T22:30', 3)).toBe('2027-01-01T01:30');
  });

  it('returns an empty string for a value that is not a date and time', () => {
    expect(addHours('', 3)).toBe('');
    expect(addHours('demà', 3)).toBe('');
  });
});
