import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Idea } from './ideas.model';
import { IdeasService } from './ideas.service';

const URL = `${environment.apiUrl}/campaigns/c1/ideas`;
const IDEAS: Idea[] = [
  {
    type: 'combat',
    title: 'El segell',
    seed: 'I si porten el seu segell?',
    entities: [{ name: 'Yrrossa', id: 'e1' }],
  },
  { type: 'social', title: 'El que no va dir', seed: 'Què amaga?', entities: [] },
  { type: 'discovery', title: 'La cripta', seed: 'Qui la va obrir?', entities: [] },
];

describe('IdeasService', () => {
  let service: IdeasService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(IdeasService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts the trimmed focus and keeps the ideas of the campaign', async () => {
    const result = service.generate('c1', '  un combat al desert ');

    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ focus: 'un combat al desert' });
    req.flush({ ideas: IDEAS });

    expect(await result).toEqual(IDEAS);
    expect(service.last('c1')).toEqual(IDEAS);
    expect(service.last('c2')).toEqual([]);
    expect(service.last(undefined)).toEqual([]);
  });

  it('sends an empty body when there is no focus', async () => {
    const result = service.generate('c1', '   ');

    const req = http.expectOne(URL);
    expect(req.request.body).toEqual({});
    req.flush({ ideas: IDEAS });
    await result;
  });

  it('keeps the previous ideas when a request fails', async () => {
    const first = service.generate('c1', '');
    http.expectOne(URL).flush({ ideas: IDEAS });
    await first;

    const second = service.generate('c1', '');
    http
      .expectOne(URL)
      .flush({ error: 'La IA no està configurada' }, { status: 503, statusText: 'Unavailable' });

    await expect(second).rejects.toBeTruthy();
    expect(service.last('c1')).toEqual(IDEAS);
  });
});
