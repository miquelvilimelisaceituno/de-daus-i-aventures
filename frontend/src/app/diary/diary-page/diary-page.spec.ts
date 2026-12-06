import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Session } from '../session.model';
import { SessionService } from '../session.service';
import { DiaryPage } from './diary-page';

const SESSIONS: Session[] = [
  {
    id: 's1',
    number: 1,
    title: 'La taverna',
    summary: null,
    startsAt: '2026-11-07T17:00:00.000Z',
    endsAt: null,
    status: 'played',
  },
  {
    id: 's2',
    number: 2,
    title: 'Pluja',
    summary: null,
    startsAt: '2026-11-14T17:00:00.000Z',
    endsAt: null,
    status: 'cancelled',
  },
  {
    id: 's3',
    number: 3,
    title: 'El pont de Ponent',
    summary: null,
    startsAt: '2026-11-28T17:00:00.000Z',
    endsAt: null,
    status: 'scheduled',
  },
];

describe('DiaryPage', () => {
  let list: ReturnType<typeof vi.fn>;
  let reload: ReturnType<typeof vi.fn>;

  function render({
    sessions = SESSIONS,
    master = true,
    archived = false,
    isLoading = false,
    error = undefined as unknown,
  } = {}) {
    reload = vi.fn();
    list = vi.fn().mockReturnValue({
      value: signal(sessions),
      isLoading: signal(isLoading),
      error: signal(error),
      reload,
    });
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
    const fixture = TestBed.createComponent(DiaryPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const titles = (page: HTMLElement) => [...page.querySelectorAll('.titol')].map((h) => h.textContent?.trim());

  it('lists the sessions of the campaign in the order of the API', () => {
    const page = render();

    expect(list.mock.calls[0][0]()).toBe('c1');
    expect(titles(page)).toEqual(['La taverna', 'Pluja', 'El pont de Ponent']);
    expect(page.querySelectorAll('.numero')[2].textContent).toBe('Sessió 3');
  });

  it('shows the date in Madrid time and the status of each session', () => {
    const page = render();

    expect(page.querySelector('time')?.textContent).toBe('dissabte, 7 de novembre del 2026, a les 18:00');
    expect(page.querySelector('time')?.getAttribute('datetime')).toBe('2026-11-07T17:00:00.000Z');
    expect([...page.querySelectorAll('.etiqueta')].map((e) => e.textContent)).toEqual([
      'Jugada',
      'Cancel·lada',
      'Programada',
    ]);
  });

  it('marks the cancelled sessions', () => {
    const page = render();

    const cards = page.querySelectorAll('app-card');
    expect(cards[1].classList).toContain('cancellada');
    expect(cards[0].classList).not.toContain('cancellada');
  });

  it('links each session to its page', () => {
    const page = render();

    expect(page.querySelector('.enllac')?.getAttribute('href')).toBe('/s1');
  });

  it('the master can create a session, but not in an archived campaign', () => {
    expect(render().textContent).toContain('Nova sessió');
    TestBed.resetTestingModule();
    expect(render({ archived: true }).textContent).not.toContain('Nova sessió');
  });

  it('links to the encounter list of the campaign, for everyone (HU-24)', async () => {
    // Amb les rutes de veritat: «../encontres» surt de /c/c1/diari.
    const empty = { value: signal([]), isLoading: signal(false), error: signal(undefined), reload: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'c/:id', children: [{ path: 'diari', children: [{ path: '', component: DiaryPage }] }] }]),
        {
          provide: CampaignContext,
          useValue: { campaign: signal({ id: 'c1' }), isMaster: signal(false), isArchived: signal(false) },
        },
        { provide: SessionService, useValue: { list: () => empty } },
      ],
    });
    const harness = await RouterTestingHarness.create('/c/c1/diari');
    const link = [...(harness.routeNativeElement as HTMLElement).querySelectorAll('a')].find(
      (a) => a.textContent?.trim() === 'Encontres',
    );

    expect(link?.getAttribute('href')).toBe('/c/c1/encontres');
  });

  it('a player cannot create sessions', () => {
    expect(render({ master: false }).textContent).not.toContain('Nova sessió');
  });

  it('shows a different empty message to the master and to a player', () => {
    expect(render({ sessions: [] }).textContent).toContain('Crea la primera');
    TestBed.resetTestingModule();
    const player = render({ sessions: [], master: false });
    expect(player.textContent).toContain('Encara no hi ha cap sessió.');
    expect(player.textContent).not.toContain('Crea la primera');
  });

  it('shows a loading message', () => {
    expect(render({ isLoading: true }).textContent).toContain('Carregant…');
  });

  it('shows the error and lets the user try again', () => {
    const page = render({ error: new Error('offline') });

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No s’ha pogut carregar el diari');
    page.querySelector<HTMLButtonElement>('button')!.click();
    expect(reload).toHaveBeenCalled();
  });
});
