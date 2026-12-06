import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Session, SessionFilters } from './session.model';
import { SessionService } from './session.service';

const URL = `${environment.apiUrl}/campaigns/c1/sessions`;
const PONT: Session = {
  id: 's1',
  number: 12,
  title: 'El pont de Ponent',
  summary: null,
  startsAt: '2026-11-28T17:00:00.000Z',
  endsAt: null,
  status: 'scheduled',
};

describe('SessionService', () => {
  let service: SessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('list', () => {
    const flushEffects = () => TestBed.tick();

    function listWith(campaignId: () => string | undefined, filters?: () => SessionFilters) {
      return TestBed.runInInjectionContext(() => service.list(campaignId, filters));
    }

    it('asks for the campaign sessions without parameters by default', async () => {
      const list = listWith(() => 'c1');
      flushEffects();

      const req = http.expectOne((r) => r.url === URL);
      expect(req.request.params.keys()).toEqual([]);
      req.flush([PONT]);
      await new Promise((resolve) => setTimeout(resolve));

      expect(list.value()).toEqual([PONT]);
    });

    it('sends status, from and to as query parameters', () => {
      listWith(
        () => 'c1',
        () => ({ status: 'played', from: '2026-11-01T00:00:00.000Z', to: '2026-12-01T00:00:00.000Z' }),
      );
      flushEffects();

      const req = http.expectOne((r) => r.url === URL);
      expect(req.request.params.get('status')).toBe('played');
      expect(req.request.params.get('from')).toBe('2026-11-01T00:00:00.000Z');
      expect(req.request.params.get('to')).toBe('2026-12-01T00:00:00.000Z');
      req.flush([]);
    });

    it('asks again when the filters change', () => {
      const filters = signal<SessionFilters>({});
      listWith(() => 'c1', filters);
      flushEffects();
      http.expectOne((r) => r.url === URL).flush([PONT]);

      filters.set({ status: 'cancelled' });
      flushEffects();

      http.expectOne((r) => r.url === URL && r.params.get('status') === 'cancelled').flush([]);
    });

    it('makes no request while there is no campaign', () => {
      listWith(() => undefined);
      flushEffects();

      http.expectNone(() => true);
    });
  });

  it('get, create, update, cancel and remove use the session URL', async () => {
    const data = { title: 'Inici', summary: null, startsAt: '2026-11-28T17:00:00.000Z', endsAt: null };

    const got = service.get('c1', 's1');
    http.expectOne({ method: 'GET', url: `${URL}/s1` }).flush(PONT);
    expect(await got).toEqual(PONT);

    const created = service.create('c1', data);
    const post = http.expectOne({ method: 'POST', url: URL });
    expect(post.request.body).toEqual(data);
    post.flush({ ...PONT, id: 's2' });
    expect((await created).id).toBe('s2');

    const updated = service.update('c1', 's1', { status: 'played' });
    const patch = http.expectOne({ method: 'PATCH', url: `${URL}/s1` });
    expect(patch.request.body).toEqual({ status: 'played' });
    patch.flush({ ...PONT, status: 'played' });
    expect((await updated).status).toBe('played');

    const cancelled = service.cancel('c1', 's1');
    http.expectOne({ method: 'POST', url: `${URL}/s1/cancel` }).flush({ ...PONT, status: 'cancelled' });
    expect((await cancelled).status).toBe('cancelled');

    const removed = service.remove('c1', 's1');
    http.expectOne({ method: 'DELETE', url: `${URL}/s1` }).flush(null, { status: 204, statusText: 'No Content' });
    await removed;
  });

  it('proposes the last number + 1, or 1 when there are no sessions', async () => {
    const next = service.nextNumber('c1');
    http.expectOne(URL).flush([PONT, { ...PONT, id: 's0', number: 3 }]);
    expect(await next).toBe(13);

    const first = service.nextNumber('c1');
    http.expectOne(URL).flush([]);
    expect(await first).toBe(1);
  });
});
