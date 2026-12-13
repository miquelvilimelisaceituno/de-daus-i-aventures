import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Session } from '../../diary/session.model';
import { SessionService } from '../../diary/session.service';
import { fakeResource } from '../../diary/testing/fake-resource';
import { ChartFactory } from '../chart-factory.service';
import { ChartData } from '../stats-data';
import { Stats, StatsFilters } from '../stats.model';
import { StatsService } from '../stats.service';
import { StatsPage } from './stats-page';

const session = (number: number, title: string): Session => ({
  id: `s${number}`,
  number,
  title,
  summary: null,
  startsAt: '2026-11-28T17:00:00.000Z',
  endsAt: null,
  status: 'played',
});
const SESSIONS = [session(1, 'La taverna'), session(2, 'El pont'), session(3, 'La cripta')];
const STATS: Stats = {
  sessionsByStatus: { scheduled: 0, played: 3, cancelled: 0 },
  encountersByType: { combat: 2, social: 1, exploration: 0, discovery: 0 },
  encountersBySession: [
    { number: 1, title: 'La taverna', count: 2 },
    { number: 2, title: 'El pont', count: 1 },
    { number: 3, title: 'La cripta', count: 0 },
  ],
  topLocations: [{ id: 'l1', name: 'Yrrossa', count: 2 }],
};

/** Un httpResource d'estadístiques fals: hasValue() com el de veritat. */
function fakeStats(
  value: Stats | undefined,
  { isLoading = false, error = undefined as unknown } = {},
) {
  const resource = fakeResource<Stats | undefined>(value, { isLoading, error });
  return { ...resource, hasValue: () => resource.value() !== undefined };
}

describe('StatsPage', () => {
  let filters: () => StatsFilters;
  let drawn: { canvas: HTMLCanvasElement; data: ChartData; destroy: ReturnType<typeof vi.fn> }[];

  function render({
    sessions = SESSIONS,
    sessionsLoading = false,
    sessionsError = undefined as unknown,
    stats = fakeStats(STATS),
  } = {}) {
    drawn = [];
    const get = vi.fn().mockImplementation((_campaignId: () => string, f: () => StatsFilters) => {
      filters = f;
      return stats;
    });
    const sessionsResource = fakeResource(sessions, {
      isLoading: sessionsLoading,
      error: sessionsError,
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }) } },
        { provide: SessionService, useValue: { list: () => sessionsResource } },
        { provide: StatsService, useValue: { get } },
        {
          provide: ChartFactory,
          useValue: {
            draw: (canvas: HTMLCanvasElement, data: ChartData) => {
              const chart = { canvas, data, destroy: vi.fn() };
              drawn.push(chart);
              return chart;
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(StatsPage);
    fixture.detectChanges();
    TestBed.tick();
    return { fixture, page: fixture.nativeElement as HTMLElement, stats, sessionsResource };
  }

  const selects = (page: HTMLElement) => [...page.querySelectorAll('select')];
  const options = (s: HTMLSelectElement) => [...s.options].map((o) => o.textContent?.trim());
  function choose(fixture: { detectChanges(): void }, s: HTMLSelectElement, value: string) {
    s.value = value;
    s.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    TestBed.tick();
  }
  const live = () => drawn.filter((chart) => chart.destroy.mock.calls.length === 0);

  it('draws the four charts, each one with its text alternative (HU-80)', () => {
    const { page } = render();

    expect([...page.querySelectorAll('h2')].map((h) => h.textContent?.trim())).toEqual([
      'Sessions per estat',
      'Encontres per tipus',
      'Encontres per sessió',
      'Llocs més visitats',
    ]);
    const canvases = [...page.querySelectorAll('canvas')];
    expect(canvases.map((c) => c.getAttribute('role'))).toEqual(['img', 'img', 'img', 'img']);
    expect(canvases[1].getAttribute('aria-label')).toBe(
      'Encontres per tipus. Combat: 2, Social: 1, Exploració: 0 i Descobriment: 0.',
    );
    expect(live().map((chart) => chart.data.kind)).toEqual([
      'doughnut',
      'bar',
      'bar',
      'horizontalBar',
    ]);
    expect(live().map((chart) => chart.canvas)).toEqual(canvases);
  });

  it('says that only the played encounters count', () => {
    const { page } = render();

    expect(page.querySelector('.nota')?.textContent).toContain(
      'Només compten els encontres jugats',
    );
  });

  it('asks for every session by default', () => {
    render();

    expect(filters()).toEqual({ fromSession: undefined, toSession: undefined });
  });

  it('offers every session in both selects, with number and title (HU-81)', () => {
    const { page } = render();

    const [from, to] = selects(page);
    expect(options(from)).toEqual([
      'La primera',
      'Sessió 1 · La taverna',
      'Sessió 2 · El pont',
      'Sessió 3 · La cripta',
    ]);
    expect(options(to)).toEqual([
      'L’última',
      'Sessió 1 · La taverna',
      'Sessió 2 · El pont',
      'Sessió 3 · La cripta',
    ]);
  });

  it('changes the interval of the request with the selects', () => {
    const { fixture, page } = render();

    choose(fixture, selects(page)[0], '2');
    choose(fixture, selects(page)[1], '3');

    expect(filters()).toEqual({ fromSession: 2, toSession: 3 });
  });

  it('only offers as end the sessions from the start on', () => {
    const { fixture, page } = render();

    choose(fixture, selects(page)[0], '2');

    expect(options(selects(page)[1])).toEqual([
      'L’última',
      'Sessió 2 · El pont',
      'Sessió 3 · La cripta',
    ]);
  });

  it('goes back to «L’última» when the end is before the new start', () => {
    const { fixture, page } = render();
    choose(fixture, selects(page)[1], '1');

    choose(fixture, selects(page)[0], '3');

    expect(filters()).toEqual({ fromSession: 3, toSession: undefined });
    expect(selects(page)[1].value).toBe('');
  });

  it('keeps the end when it is still after the start', () => {
    const { fixture, page } = render();
    choose(fixture, selects(page)[1], '3');

    choose(fixture, selects(page)[0], '2');

    expect(filters()).toEqual({ fromSession: 2, toSession: 3 });
  });

  it('«La primera» removes the start again', () => {
    const { fixture, page } = render();
    choose(fixture, selects(page)[0], '2');

    choose(fixture, selects(page)[0], '');

    expect(filters()).toEqual({ fromSession: undefined, toSession: undefined });
  });

  it('draws the four charts again when the data change, and destroys the old ones', () => {
    const { fixture, stats } = render();
    const first = [...drawn];

    stats.set({ ...STATS, encountersByType: { ...STATS.encountersByType, combat: 5 } });
    fixture.detectChanges();
    TestBed.tick();

    expect(first.every((chart) => chart.destroy.mock.calls.length === 1)).toBe(true);
    expect(live()).toHaveLength(4);
    expect(live()[1].data.values).toEqual([5, 1, 0, 0]);
  });

  it('without locations shows a message instead of the chart', () => {
    const { page } = render({ stats: fakeStats({ ...STATS, topLocations: [] }) });

    expect(page.querySelectorAll('canvas')).toHaveLength(3);
    expect(page.textContent).toContain('Cap encontre jugat en un lloc en aquestes sessions.');
    expect(live()).toHaveLength(3);
  });

  it('destroys the charts when leaving the page', () => {
    const { fixture } = render();

    fixture.destroy();

    expect(drawn.every((chart) => chart.destroy.mock.calls.length === 1)).toBe(true);
  });

  it('shows an empty state when the campaign has no sessions yet', () => {
    const { page } = render({ sessions: [] });

    expect(page.querySelector('.buit')?.textContent).toContain('Encara no hi ha cap sessió');
    expect(page.querySelector('select')).toBeNull();
    expect(drawn).toHaveLength(0);
  });

  it('shows a loading message while the sessions or the statistics arrive', () => {
    expect(render({ sessions: [], sessionsLoading: true }).page.textContent).toContain(
      'Carregant…',
    );
    TestBed.resetTestingModule();
    expect(render({ stats: fakeStats(undefined, { isLoading: true }) }).page.textContent).toContain(
      'Carregant…',
    );
  });

  it('shows the error of the sessions and lets the user try again', () => {
    const { fixture, page, sessionsResource } = render({ sessionsError: new Error('500') });

    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'No s’han pogut carregar les sessions.',
    );
    page.querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();

    expect(sessionsResource.reloads()).toBe(1);
  });

  it('shows the error of the statistics and lets the user try again', () => {
    const { fixture, page, stats } = render({
      stats: fakeStats(undefined, { error: new Error('500') }),
    });

    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'No s’han pogut carregar les estadístiques.',
    );
    page.querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();

    expect(stats.reloads()).toBe(1);
  });
});