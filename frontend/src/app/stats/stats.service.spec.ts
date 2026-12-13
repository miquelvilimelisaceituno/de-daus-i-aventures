import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Stats, StatsFilters } from './stats.model';
import { StatsService } from './stats.service';

const URL = `${environment.apiUrl}/campaigns/c1/stats`;
const STATS: Stats = {
  sessionsByStatus: { scheduled: 1, played: 2, cancelled: 0 },
  encountersByType: { combat: 1, social: 1, exploration: 1, discovery: 0 },
  encountersBySession: [{ number: 1, title: 'La taverna', count: 3 }],
  topLocations: [{ id: 'l1', name: 'Yrrossa', count: 2 }],
};

describe('StatsService', () => {
  let service: StatsService;
  let http: HttpTestingController;
  const flushEffects = () => TestBed.tick();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StatsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function getWith(campaignId: () => string | undefined, filters?: () => StatsFilters) {
    return TestBed.runInInjectionContext(() => service.get(campaignId, filters));
  }

  it('asks for the statistics of the campaign without parameters by default', async () => {
    const stats = getWith(() => 'c1');
    flushEffects();

    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.keys()).toEqual([]);
    req.flush(STATS);
    await new Promise((resolve) => setTimeout(resolve));

    expect(stats.value()).toEqual(STATS);
  });

  it('sends the interval of sessions as fromSession and toSession', () => {
    getWith(
      () => 'c1',
      () => ({ fromSession: 2, toSession: 5 }),
    );
    flushEffects();

    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.get('fromSession')).toBe('2');
    expect(req.request.params.get('toSession')).toBe('5');
    req.flush(STATS);
  });

  it('asks again when the interval changes (HU-81)', () => {
    const filters = signal<StatsFilters>({});
    getWith(() => 'c1', filters);
    flushEffects();
    http.expectOne((r) => r.url === URL).flush(STATS);

    filters.set({ fromSession: 3 });
    flushEffects();

    const req = http.expectOne((r) => r.url === URL && r.params.get('fromSession') === '3');
    expect(req.request.params.has('toSession')).toBe(false);
    req.flush(STATS);
  });

  it('does not ask anything without a campaign', () => {
    getWith(() => undefined);
    flushEffects();

    http.expectNone(() => true);
  });
});