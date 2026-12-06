import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { EncounterService } from '../encounter.service';
import { EMBOSCADA, fakeResource } from '../testing/fake-resource';
import { Session } from '../session.model';
import { SessionService } from '../session.service';
import { SessionPage } from './session-page';

const PONT: Session = {
  id: 's3',
  number: 3,
  title: 'El pont de Ponent',
  summary: 'El grup arriba al pont.\nHi ha boira.',
  startsAt: '2026-11-28T17:00:00.000Z',
  endsAt: '2026-11-28T21:00:00.000Z',
  status: 'scheduled',
};

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));
const httpError = (status: number, error = 'Error') => new HttpErrorResponse({ status, error: { error } });

describe('SessionPage', () => {
  type Mock = ReturnType<typeof vi.fn>;
  let service: { get: Mock; update: Mock; cancel: Mock; remove: Mock };
  let navigate: ReturnType<typeof vi.spyOn>;
  let confirmSpy: ReturnType<typeof vi.spyOn>;

  async function render({
    session = PONT as Session | HttpErrorResponse,
    master = true,
    archivedCampaign = false,
  } = {}) {
    service = {
      // HttpErrorResponse no és un Error: cal comprovar-ho amb la seva pròpia classe.
      get: session instanceof HttpErrorResponse ? vi.fn().mockRejectedValue(session) : vi.fn().mockResolvedValue(session),
      update: vi.fn().mockImplementation((_c: string, _id: string, changes: Partial<Session>) =>
        Promise.resolve({ ...PONT, ...changes }),
      ),
      cancel: vi.fn().mockResolvedValue({ ...PONT, status: 'cancelled' }),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CampaignContext,
          useValue: { campaign: signal({ id: 'c1' }), isMaster: signal(master), isArchived: signal(archivedCampaign) },
        },
        { provide: SessionService, useValue: service },
        // Els encontres de la sessió (SessionEncounters) tenen el seu propi spec.
        { provide: EncounterService, useValue: { list: () => fakeResource([EMBOSCADA]) } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(SessionPage);
    fixture.componentRef.setInput('sessionId', 's3');
    await fixture.whenStable();
    await settle();
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => vi.restoreAllMocks());

  const button = (page: HTMLElement, text: string) =>
    [...page.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(text));

  async function click(fixture: { detectChanges(): void }, page: HTMLElement, text: string) {
    button(page, text)!.click();
    await settle();
    fixture.detectChanges();
  }

  it('loads the session of the URL and shows its number, title, status, dates and summary', async () => {
    const { page } = await render();

    expect(service.get).toHaveBeenCalledWith('c1', 's3');
    expect(page.querySelector('.numero')?.textContent).toBe('Sessió 3');
    expect(page.querySelector('h1')?.textContent).toBe('El pont de Ponent');
    expect(page.querySelector('.etiqueta')?.textContent).toBe('Programada');
    expect(page.querySelector('.data')?.textContent).toContain('dissabte, 28 de novembre del 2026, a les 18:00');
    expect(page.querySelector('.data')?.textContent).toContain('22:00');
    expect(page.querySelector('.resum')?.textContent).toBe('El grup arriba al pont.\nHi ha boira.');
  });

  it('says so when there is no summary or end time', async () => {
    const { page } = await render({ session: { ...PONT, summary: null, endsAt: null } });

    expect(page.querySelector('.sense-resum')?.textContent).toBe('Sense resum.');
    expect(page.querySelectorAll('.data time').length).toBe(1);
  });

  it('shows "not found" for a 404', async () => {
    const { page } = await render({ session: httpError(404) });

    expect(page.querySelector('h1')?.textContent).toBe('No trobada');
  });

  it('shows the error and retries for other errors', async () => {
    const { fixture, page } = await render({ session: httpError(500) });
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No s’ha pogut carregar la sessió');

    service.get.mockResolvedValue(PONT);
    await click(fixture, page, 'Torna-ho a provar');

    expect(service.get).toHaveBeenCalledTimes(2);
    expect(page.querySelector('h1')?.textContent).toBe('El pont de Ponent');
  });

  it('a player sees the session but no actions', async () => {
    const { page } = await render({ master: false });

    expect(page.querySelector('h1')?.textContent).toBe('El pont de Ponent');
    expect(page.querySelector('.accions')).toBeNull();
  });

  it('the master has no actions in an archived campaign', async () => {
    const { page } = await render({ archivedCampaign: true });

    expect(page.querySelector('.accions')).toBeNull();
  });

  it('offers the actions that fit each status', async () => {
    const scheduled = (await render()).page;
    expect(button(scheduled, 'Marca-la com a jugada')).toBeDefined();
    expect(button(scheduled, 'Cancel·la-la')).toBeDefined();
    expect(scheduled.querySelector('a[href$="/editar"]')).not.toBeNull();

    TestBed.resetTestingModule();
    const played = (await render({ session: { ...PONT, status: 'played' } })).page;
    expect(button(played, 'Torna-la a programada')).toBeDefined();
    expect(button(played, 'Cancel·la-la')).toBeUndefined();

    TestBed.resetTestingModule();
    const cancelled = (await render({ session: { ...PONT, status: 'cancelled' } })).page;
    expect(button(cancelled, 'Torna-la a programar')).toBeDefined();
    expect(button(cancelled, 'Marca-la com a jugada')).toBeUndefined();
  });

  it('marks the session as played and shows it as the API returns it', async () => {
    const { fixture, page } = await render();

    await click(fixture, page, 'Marca-la com a jugada');

    expect(service.update).toHaveBeenCalledWith('c1', 's3', { status: 'played' });
    expect(page.querySelector('.etiqueta')?.textContent).toBe('Jugada');
  });

  it('schedules a played session again', async () => {
    const { fixture, page } = await render({ session: { ...PONT, status: 'played' } });

    await click(fixture, page, 'Torna-la a programada');

    expect(service.update).toHaveBeenCalledWith('c1', 's3', { status: 'scheduled' });
    expect(page.querySelector('.etiqueta')?.textContent).toBe('Programada');
  });

  it('cancels after confirming', async () => {
    const { fixture, page } = await render();

    await click(fixture, page, 'Cancel·la-la');

    expect(confirmSpy).toHaveBeenCalled();
    expect(service.cancel).toHaveBeenCalledWith('c1', 's3');
    expect(page.querySelector('.etiqueta')?.textContent).toBe('Cancel·lada');
  });

  it('does not cancel when the master says no', async () => {
    const { fixture, page } = await render();
    confirmSpy.mockReturnValue(false);

    await click(fixture, page, 'Cancel·la-la');

    expect(service.cancel).not.toHaveBeenCalled();
  });

  it('deletes after confirming and goes back to the diary', async () => {
    const { fixture, page } = await render();

    await click(fixture, page, 'Elimina-la');

    expect(service.remove).toHaveBeenCalledWith('c1', 's3');
    expect(navigate).toHaveBeenCalledWith(['..'], expect.objectContaining({ relativeTo: expect.anything() }));
  });

  it('does not delete when the master says no', async () => {
    const { fixture, page } = await render();
    confirmSpy.mockReturnValue(false);

    await click(fixture, page, 'Elimina-la');

    expect(service.remove).not.toHaveBeenCalled();
  });

  it('shows the API message when a session with played encounters cannot be deleted', async () => {
    const { fixture, page } = await render();
    service.remove.mockRejectedValue(httpError(409, "Té encontres jugats: cancel·la-la en lloc d'eliminar-la"));

    await click(fixture, page, 'Elimina-la');

    expect(page.querySelector('[role="alert"]')?.textContent).toBe(
      "Té encontres jugats: cancel·la-la en lloc d'eliminar-la",
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows the API message when an action fails', async () => {
    const { fixture, page } = await render();
    service.cancel.mockRejectedValue(httpError(409, 'Només es pot cancel·lar una sessió programada'));

    await click(fixture, page, 'Cancel·la-la');

    expect(page.querySelector('[role="alert"]')?.textContent).toBe('Només es pot cancel·lar una sessió programada');
  });

  it('sends only one request on a double click', async () => {
    const { fixture, page } = await render();
    let resolve!: (s: Session) => void;
    service.update.mockReturnValue(new Promise<Session>((r) => (resolve = r)));

    button(page, 'Marca-la com a jugada')!.click();
    fixture.detectChanges();
    button(page, 'Marca-la com a jugada')!.click();
    resolve({ ...PONT, status: 'played' });
    await settle();

    expect(service.update).toHaveBeenCalledTimes(1);
  });

  it('shows the encounters of the session below it, with a link to add one (master)', async () => {
    const { page } = await render();

    expect(page.querySelector('app-session-encounters h3')?.textContent).toBe('Emboscada al pont');
    const add = [...page.querySelectorAll('app-session-encounters a')].find((a) => a.textContent?.includes('Nou encontre'));
    expect(add?.getAttribute('href')).toBe('/c/c1/encontres/nou?sessio=s3');
  });

  it('a cancelled session does not offer to add encounters, and a player gets no actions', async () => {
    const cancelled = await render({ session: { ...PONT, status: 'cancelled' } });
    expect(cancelled.page.querySelector('app-session-encounters')?.textContent).not.toContain('Nou encontre');
    TestBed.resetTestingModule();

    const player = await render({ master: false });
    expect(player.page.querySelectorAll('app-session-encounters button').length).toBe(0);
  });
});
