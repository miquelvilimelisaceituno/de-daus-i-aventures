import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { EncounterData, EncounterFilters } from './encounter.model';
import { EncounterService } from './encounter.service';
import { EMBOSCADA } from './testing/fake-resource';

const CAMPAIGN = `${environment.apiUrl}/campaigns/c1`;
const URL = `${CAMPAIGN}/encounters`;

const DATA: EncounterData = {
  sessionId: 's3',
  title: 'Emboscada al pont',
  type: 'combat',
  description: null,
  status: 'planned',
  locationId: 'e1',
  participantIds: ['e2'],
};

describe('EncounterService', () => {
  let service: EncounterService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(EncounterService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // Per provar un httpResource: TestBed.tick() i esperar una volta del bucle d'esdeveniments.
  const flushEffects = () => TestBed.tick();
  const nextTurn = () => new Promise((resolve) => setTimeout(resolve));

  describe('list', () => {
    function listWith(campaignId: () => string | undefined, filters?: () => EncounterFilters) {
      return TestBed.runInInjectionContext(() => service.list(campaignId, filters));
    }

    it('asks for the campaign encounters without parameters by default', async () => {
      const list = listWith(() => 'c1');
      flushEffects();

      const req = http.expectOne((r) => r.url === URL);
      expect(req.request.params.keys()).toEqual([]);
      req.flush([EMBOSCADA]);
      await nextTurn();

      expect(list.value()).toEqual([EMBOSCADA]);
    });

    it('sends only the filters that have a value', () => {
      listWith(
        () => 'c1',
        () => ({ sessionId: 's3', type: 'combat', locationId: '', participantId: 'e2', status: undefined }),
      );
      flushEffects();

      const req = http.expectOne((r) => r.url === URL);
      expect(req.request.params.keys().sort()).toEqual(['participantId', 'sessionId', 'type']);
      expect(req.request.params.get('sessionId')).toBe('s3');
      expect(req.request.params.get('type')).toBe('combat');
      expect(req.request.params.get('participantId')).toBe('e2');
      req.flush([]);
    });

    it('asks again when the filters change', () => {
      const filters = signal<EncounterFilters>({});
      listWith(() => 'c1', filters);
      flushEffects();
      http.expectOne((r) => r.url === URL).flush([EMBOSCADA]);

      filters.set({ status: 'played' });
      flushEffects();

      http.expectOne((r) => r.url === URL && r.params.get('status') === 'played').flush([]);
    });

    it('makes no request while there is no campaign', () => {
      const list = listWith(() => undefined);
      flushEffects();

      http.expectNone(() => true);
      expect(list.value()).toEqual([]);
    });
  });

  describe('appearances', () => {
    it('asks for the encounters where the entity appears (HU-34)', async () => {
      const list = TestBed.runInInjectionContext(() => service.appearances(() => 'c1', () => 'e2'));
      flushEffects();

      http.expectOne(`${CAMPAIGN}/entities/e2/appearances`).flush([EMBOSCADA]);
      await nextTurn();

      expect(list.value()).toEqual([EMBOSCADA]);
    });

    it('makes no request while there is no campaign', () => {
      TestBed.runInInjectionContext(() => service.appearances(() => undefined, () => 'e2'));
      flushEffects();

      http.expectNone(() => true);
    });
  });

  it('get, create, update and remove use the encounter routes', async () => {
    const got = service.get('c1', 'en1');
    http.expectOne({ method: 'GET', url: `${URL}/en1` }).flush(EMBOSCADA);
    expect(await got).toEqual(EMBOSCADA);

    const created = service.create('c1', DATA);
    const post = http.expectOne({ method: 'POST', url: URL });
    expect(post.request.body).toEqual(DATA);
    post.flush(EMBOSCADA);
    expect(await created).toEqual(EMBOSCADA);

    const updated = service.update('c1', 'en1', { status: 'played' });
    const patch = http.expectOne({ method: 'PATCH', url: `${URL}/en1` });
    expect(patch.request.body).toEqual({ status: 'played' });
    patch.flush({ ...EMBOSCADA, status: 'played' });
    expect((await updated).status).toBe('played');

    const removed = service.remove('c1', 'en1');
    http.expectOne({ method: 'DELETE', url: `${URL}/en1` }).flush(null);
    await removed;
  });

  it('reorder sends all the ids of the session in the new order (HU-22)', async () => {
    const reordered = service.reorder('c1', 's3', ['en2', 'en1']);

    const req = http.expectOne({ method: 'PATCH', url: `${CAMPAIGN}/sessions/s3/encounters/order` });
    expect(req.request.body).toEqual({ ids: ['en2', 'en1'] });
    req.flush([EMBOSCADA]);

    expect(await reordered).toEqual([EMBOSCADA]);
  });
});
