import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { DateClickInfo, EventClickInfo, EventDropInfo, FullCalendarComponent } from '@fullcalendar/angular';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Session, SessionFilters } from '../../diary/session.model';
import { SessionService } from '../../diary/session.service';
import { fakeResource } from '../../diary/testing/fake-resource';
import { CalendarPage } from './calendar-page';

// Les sessions cauen al mes actual, que és el que obre el calendari. Hora local: el mateix
// resultat a la CI (UTC) que a Madrid.
const now = new Date();
const day = (d: number) => new Date(now.getFullYear(), now.getMonth(), d, 19, 0).toISOString();

const SESSIONS: Session[] = [
  { id: 's1', number: 1, title: 'La taverna', summary: null, startsAt: day(5), endsAt: null, status: 'played' },
  { id: 's2', number: 2, title: 'Pluja', summary: null, startsAt: day(12), endsAt: null, status: 'cancelled' },
  { id: 's3', number: 3, title: 'El pont', summary: null, startsAt: day(19), endsAt: null, status: 'scheduled' },
];

describe('CalendarPage', () => {
  let list: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let cancel: ReturnType<typeof vi.fn>;
  let remove: ReturnType<typeof vi.fn>;
  let resource: ReturnType<typeof fakeResource<Session[]>>;

  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  async function render({
    master = true,
    archived = false,
    error = undefined as unknown,
    updated = vi.fn().mockImplementation(async (_c: string, id: string, dates: object) => ({
      ...SESSIONS.find((s) => s.id === id)!,
      ...dates,
    })),
    removed = vi.fn().mockResolvedValue(undefined),
  } = {}) {
    cancel = vi.fn().mockImplementation(async (_c: string, id: string) => ({
      ...SESSIONS.find((s) => s.id === id)!,
      status: 'cancelled',
    }));
    remove = removed;
    resource = fakeResource(SESSIONS, { error });
    list = vi.fn().mockReturnValue(resource);
    update = updated;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CampaignContext,
          useValue: { campaign: signal({ id: 'c1' }), isMaster: signal(master), isArchived: signal(archived) },
        },
        { provide: SessionService, useValue: { list, update, cancel, remove } },
      ],
    });
    const fixture = TestBed.createComponent(CalendarPage);
    await fixture.whenStable();
    return fixture;
  }

  const page = (fixture: { nativeElement: unknown }) => fixture.nativeElement as HTMLElement;
  const calendar = (fixture: Awaited<ReturnType<typeof render>>): FullCalendarComponent =>
    fixture.debugElement.query(By.directive(FullCalendarComponent)).componentInstance;
  const view = (fixture: Awaited<ReturnType<typeof render>>) => calendar(fixture).getApi().view.type;

  /** Clicar una sessió del calendari, com ho faria FullCalendar. */
  async function open(fixture: Awaited<ReturnType<typeof render>>, id: string) {
    calendar(fixture).options!.eventClick!({ event: { id }, jsEvent: { preventDefault: vi.fn() } } as unknown as EventClickInfo);
    await fixture.whenStable();
    return page(fixture).querySelector<HTMLElement>('.panell');
  }
  const buttons = (panel: HTMLElement | null) =>
    [...(panel?.querySelectorAll<HTMLElement>('a, button') ?? [])].map((b) => b.textContent?.trim());
  const press = (panel: HTMLElement | null, text: string) =>
    [...(panel?.querySelectorAll<HTMLElement>('button') ?? [])].find((b) => b.textContent?.trim() === text)!.click();

  /** El que FullCalendar passa a eventDrop quan s'arrossega una sessió (no es pot arrossegar a jsdom). */
  function drop(id: string, start: Date, end: Date | null = null) {
    const revert = vi.fn();
    return { info: { event: { id, start, end }, revert } as unknown as EventDropInfo, revert };
  }

  it('shows the month view in Catalan, with the toolbar to change month', async () => {
    const fixture = await render();
    expect(page(fixture).querySelector('[aria-label="Següent"]')).not.toBeNull();
    expect(page(fixture).textContent).toContain('Avui');

    expect(page(fixture).querySelector('h1')?.textContent).toBe('Calendari');
    expect(page(fixture).textContent).toContain('dilluns');
    expect(view(fixture)).toBe('dayGridMonth');
  });

  it('«Última sessió jugada» goes to the month of the last played session', async () => {
    const fixture = await render();
    const [, filters] = list.mock.calls[1] as [() => string | undefined, () => SessionFilters];
    expect(filters()).toEqual({ status: 'played' });
    const gotoDate = vi.spyOn(calendar(fixture).getApi(), 'gotoDate');

    [...page(fixture).querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Última sessió jugada')!.click();

    // El recurs de prova torna les tres sessions: la més tardana és la 3.
    expect(gotoDate).toHaveBeenCalledWith(day(19));
  });

  it('clicking a session brings the panel into view', async () => {
    const fixture = await render();
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;

    await open(fixture, 's1');
    await new Promise((resolve) => setTimeout(resolve));

    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }));
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('asks for the sessions of the campaign in the visible range', async () => {
    await render();

    const [campaignId, filters] = list.mock.calls[0] as [() => string | undefined, () => SessionFilters];
    const { from, to } = filters();
    expect(campaignId()).toBe('c1');
    expect(new Date(from!).getTime()).toBeLessThanOrEqual(new Date(day(1)).getTime());
    expect(new Date(to!).getTime()).toBeGreaterThan(new Date(day(28)).getTime());
  });

  it('shows the sessions with their number and title', async () => {
    const fixture = await render();

    expect(page(fixture).textContent).toContain('1. La taverna');
    expect(page(fixture).textContent).toContain('3. El pont');
  });

  it('hides the sessions of an unchecked status', async () => {
    const fixture = await render();
    const boxes = page(fixture).querySelectorAll<HTMLInputElement>('.filtre input');
    expect([...page(fixture).querySelectorAll('.filtre')].map((l) => l.textContent?.trim())).toEqual([
      'Programada',
      'Jugada',
      'Cancel·lada',
    ]);

    boxes[2].click();
    await fixture.whenStable();

    expect(page(fixture).textContent).not.toContain('2. Pluja');
    expect(page(fixture).textContent).toContain('1. La taverna');
  });

  it('the master can create a session, but not a player nor in an archived campaign', async () => {
    expect(page(await render()).textContent).toContain('Nova sessió');
    TestBed.resetTestingModule();
    expect(page(await render({ master: false })).textContent).not.toContain('Nova sessió');
    TestBed.resetTestingModule();
    expect(page(await render({ archived: true })).textContent).not.toContain('Nova sessió');
  });

  it('shows an error and lets the user try again', async () => {
    const fixture = await render({ error: new Error('offline') });

    expect(page(fixture).querySelector('[role="alert"]')?.textContent).toContain('No s’han pogut carregar');
    page(fixture).querySelector<HTMLButtonElement>('.missatge + button')?.click();
    expect(resource.reloads()).toBe(1);
  });

  it('shows the month as a list on narrow screens', async () => {
    (window as { matchMedia?: unknown }).matchMedia = (query: string) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });

    const fixture = await render();

    expect(view(fixture)).toBe('listMonth');
  });

  it('clicking a day opens the form of a new session on that day (HU-54)', async () => {
    const fixture = await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    calendar(fixture).options!.dateClick!({ dateStr: '2026-12-12' } as DateClickInfo);

    expect(navigate).toHaveBeenCalledWith(['../diari/nova'], expect.objectContaining({ queryParams: { data: '2026-12-12' } }));
  });

  it('clicking a day does nothing for a player nor in an archived campaign', async () => {
    expect(calendar(await render({ master: false })).options!.dateClick).toBeUndefined();
    TestBed.resetTestingModule();
    expect(calendar(await render({ archived: true })).options!.dateClick).toBeUndefined();
  });

  it('dragging a session saves its new dates and keeps it there (HU-54)', async () => {
    const fixture = await render();
    const start = new Date(now.getFullYear(), now.getMonth(), 20, 19, 0);
    const { info, revert } = drop('s3', start);

    await calendar(fixture).options!.eventDrop!(info);

    expect(update).toHaveBeenCalledWith('c1', 's3', { startsAt: start.toISOString(), endsAt: null });
    expect(resource.value().find((s) => s.id === 's3')?.startsAt).toBe(start.toISOString());
    expect(revert).not.toHaveBeenCalled();
  });

  it('if the API refuses the move, the session goes back and the message is shown', async () => {
    const refused = vi.fn().mockRejectedValue(
      new HttpErrorResponse({ status: 400, error: { error: 'L’hora de fi ha de ser posterior a la d’inici' } }),
    );
    const fixture = await render({ updated: refused });
    const { info, revert } = drop('s3', new Date(now.getFullYear(), now.getMonth(), 20, 19, 0));

    await calendar(fixture).options!.eventDrop!(info);
    await fixture.whenStable();

    expect(revert).toHaveBeenCalled();
    expect(page(fixture).querySelector('[role="alert"]')?.textContent).toContain('L’hora de fi ha de ser posterior');
    expect(resource.value().find((s) => s.id === 's3')?.startsAt).toBe(day(19));
  });

  it('clicking a session opens a panel with its date, status and a link to it (D55)', async () => {
    const fixture = await render({ master: false });

    const panel = await open(fixture, 's3');

    expect(panel?.querySelector('h2')?.textContent).toBe('3. El pont');
    expect(panel?.textContent).toContain('Programada');
    expect(panel?.querySelector('a')?.getAttribute('href')).toBe('/diari/s3');
    expect(buttons(panel)).toEqual(['Obre la sessió', 'Tanca']);
  });

  it('the master can also edit, cancel and delete it from the panel', async () => {
    const fixture = await render();

    const panel = await open(fixture, 's3');

    expect(buttons(panel)).toEqual(['Obre la sessió', 'Edita', 'Cancel·la', 'Elimina', 'Tanca']);
    expect(buttons(await open(fixture, 's1'))).not.toContain('Cancel·la');
  });

  it('cancelling asks first and then marks the session as cancelled', async () => {
    const fixture = await render();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const panel = await open(fixture, 's3');

    press(panel, 'Cancel·la');
    expect(cancel).not.toHaveBeenCalled();
    press(panel, 'Cancel·la');
    await fixture.whenStable();

    expect(confirm).toHaveBeenCalledTimes(2);
    expect(cancel).toHaveBeenCalledWith('c1', 's3');
    expect(page(fixture).querySelector('.panell')?.textContent).toContain('Cancel·lada');
    expect(buttons(page(fixture).querySelector('.panell'))).not.toContain('Cancel·la');
  });

  it('deleting removes the session and closes the panel', async () => {
    const fixture = await render();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    press(await open(fixture, 's3'), 'Elimina');
    await fixture.whenStable();

    expect(remove).toHaveBeenCalledWith('c1', 's3');
    expect(page(fixture).querySelector('.panell')).toBeNull();
    expect(page(fixture).textContent).not.toContain('3. El pont');
  });

  it('a session with played encounters is not deleted and the API message is shown', async () => {
    const refused = vi.fn().mockRejectedValue(
      new HttpErrorResponse({ status: 409, error: { error: 'Té encontres jugats: cancel·la-la en lloc d’eliminar-la' } }),
    );
    const fixture = await render({ removed: refused });
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    press(await open(fixture, 's1'), 'Elimina');
    await fixture.whenStable();

    expect(page(fixture).querySelector('[role="alert"]')?.textContent).toContain('cancel·la-la en lloc');
    expect(page(fixture).querySelector('.panell h2')?.textContent).toBe('1. La taverna');
  });

  it('closing the panel hides it', async () => {
    const fixture = await render();

    press(await open(fixture, 's3'), 'Tanca');
    await fixture.whenStable();

    expect(page(fixture).querySelector('.panell')).toBeNull();
  });
});