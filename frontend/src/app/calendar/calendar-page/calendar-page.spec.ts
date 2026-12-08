import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { FullCalendarComponent } from '@fullcalendar/angular';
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
  let resource: ReturnType<typeof fakeResource<Session[]>>;

  afterEach(() => {
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  async function render({ master = true, archived = false, error = undefined as unknown } = {}) {
    resource = fakeResource(SESSIONS, { error });
    list = vi.fn().mockReturnValue(resource);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CampaignContext,
          useValue: { campaign: signal({ id: 'c1' }), isMaster: signal(master), isArchived: signal(archived) },
        },
        { provide: SessionService, useValue: { list } },
      ],
    });
    const fixture = TestBed.createComponent(CalendarPage);
    await fixture.whenStable();
    return fixture;
  }

  const page = (fixture: { nativeElement: unknown }) => fixture.nativeElement as HTMLElement;
  const view = (fixture: Awaited<ReturnType<typeof render>>) =>
    fixture.debugElement.query(By.directive(FullCalendarComponent)).componentInstance.getApi().view.type;

  it('shows the month view in Catalan', async () => {
    const fixture = await render();

    expect(page(fixture).querySelector('h1')?.textContent).toBe('Calendari');
    expect(page(fixture).textContent).toContain('dilluns');
    expect(view(fixture)).toBe('dayGridMonth');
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
});
