import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Entity } from '../../compendium/entity.model';
import { EntityService } from '../../compendium/entity.service';
import { Encounter } from '../encounter.model';
import { EncounterService } from '../encounter.service';
import { Session } from '../session.model';
import { SessionService } from '../session.service';
import { EMBOSCADA, fakeResource } from '../testing/fake-resource';
import { EncounterFormPage } from './encounter-form-page';

const session = (id: string, number: number, status: Session['status'] = 'scheduled'): Session => ({
  id,
  number,
  title: `Sessió ${number}`,
  summary: null,
  startsAt: '2026-11-28T17:00:00.000Z',
  endsAt: null,
  status,
});
const SESSIONS = [session('s1', 1, 'played'), session('s2', 2, 'cancelled'), session('s3', 3), session('s4', 4)];

const entity = (id: string, type: Entity['type'], name: string, isSecret = false): Entity => ({
  id,
  type,
  name,
  description: null,
  imageUrl: null,
  isSecret,
  archivedAt: null,
});
// El que retorna la llista del compendi al màster: sense les arxivades.
const ENTITIES = [
  entity('e1', 'location', 'El pont de Ponent'),
  entity('e2', 'npc', 'Brugal el Vell'),
  entity('e3', 'faction', 'La Mà Negra', true),
  entity('e4', 'location', 'La cripta', true),
];

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('EncounterFormPage', () => {
  type Mock = ReturnType<typeof vi.fn>;
  let service: { get: Mock; create: Mock; update: Mock };
  let navigate: ReturnType<typeof vi.spyOn>;

  async function render({
    encounterId = undefined as string | undefined,
    sessio = undefined as string | undefined,
    get = vi.fn().mockResolvedValue(EMBOSCADA),
  } = {}) {
    service = {
      get,
      create: vi.fn().mockResolvedValue({ ...EMBOSCADA, id: 'en9', sessionId: 's4' }),
      update: vi.fn().mockImplementation((_c: string, _id: string, data: Partial<Encounter>) =>
        Promise.resolve({ ...EMBOSCADA, ...data }),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }) } },
        { provide: EncounterService, useValue: service },
        { provide: SessionService, useValue: { list: vi.fn().mockReturnValue(fakeResource(SESSIONS)) } },
        { provide: EntityService, useValue: { list: vi.fn().mockReturnValue(fakeResource(ENTITIES)) } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(EncounterFormPage);
    if (encounterId) fixture.componentRef.setInput('encounterId', encounterId);
    if (sessio) fixture.componentRef.setInput('sessio', sessio);
    await fixture.whenStable();
    await settle();
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => vi.restoreAllMocks());

  /** Els selectors, per ordre: tipus, sessió, estat i lloc. */
  const selects = (page: HTMLElement) => {
    const [type, sessionId, status, locationId] = page.querySelectorAll('select');
    return { type, sessionId, status, locationId };
  };
  const options = (select: HTMLSelectElement) => [...select.options].map((o) => o.textContent?.trim());
  const checkboxes = (page: HTMLElement) => [...page.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  const checkboxLabels = (page: HTMLElement) => [...page.querySelectorAll('.opcio')].map((l) => l.textContent?.trim());

  function choose(select: HTMLSelectElement, value: string) {
    select.value = value;
    select.dispatchEvent(new Event('change'));
  }

  function type(page: HTMLElement, title: string) {
    const input = page.querySelector<HTMLInputElement>('app-field input')!;
    input.value = title;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(fixture: { detectChanges(): void }, page: HTMLElement) {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
    fixture.detectChanges();
  }

  describe('create', () => {
    it('offers the sessions that are not cancelled, with the one of the URL chosen', async () => {
      const { page } = await render({ sessio: 's3' });

      expect(page.querySelector('h1')?.textContent).toBe('Nou encontre');
      expect(options(selects(page).sessionId)).toEqual(['Tria una sessió', 'Sessió 1 · Sessió 1', 'Sessió 3 · Sessió 3', 'Sessió 4 · Sessió 4']);
      expect(selects(page).sessionId.value).toBe('s3');
      expect(selects(page).status.value).toBe('planned');
    });

    it('offers locations as the place and NPCs and factions as participants (D42: no characters)', async () => {
      const { page } = await render({ sessio: 's3' });

      expect(options(selects(page).locationId)).toEqual(['Sense lloc', 'El pont de Ponent', 'La cripta (secreta)']);
      expect(checkboxLabels(page)).toEqual(['Brugal el Vell', 'La Mà Negra (secreta)']);
    });

    it('shows the errors and does not send anything while the form is not valid', async () => {
      const { fixture, page } = await render();

      await submit(fixture, page);

      expect(service.create).not.toHaveBeenCalled();
      const errors = [...page.querySelectorAll('.error-camp, app-field [role="alert"], app-field .error')].map((e) =>
        e.textContent?.trim(),
      );
      expect(errors).toEqual(expect.arrayContaining(['El títol és obligatori', 'Tria un tipus', 'Tria una sessió']));
    });

    it('creates the encounter and goes to its session', async () => {
      const { fixture, page } = await render({ sessio: 's3' });

      type(page, '  Emboscada al pont ');
      choose(selects(page).type, 'combat');
      choose(selects(page).sessionId, 's4');
      choose(selects(page).locationId, 'e1');
      checkboxes(page)[1].click();
      checkboxes(page)[0].click();
      checkboxes(page)[1].click(); // el treu
      const textarea = page.querySelector('textarea')!;
      textarea.value = '  ';
      textarea.dispatchEvent(new Event('input'));
      await submit(fixture, page);

      expect(service.create).toHaveBeenCalledWith('c1', {
        sessionId: 's4',
        title: 'Emboscada al pont',
        type: 'combat',
        status: 'planned',
        locationId: 'e1',
        participantIds: ['e2'],
        description: null,
      });
      expect(navigate).toHaveBeenCalledWith(['/c', 'c1', 'diari', 's4']);
    });

    it('sends locationId null when there is no place, and status played if chosen', async () => {
      const { fixture, page } = await render({ sessio: 's3' });

      type(page, 'La taverna');
      choose(selects(page).type, 'social');
      choose(selects(page).status, 'played');
      await submit(fixture, page);

      expect(service.create).toHaveBeenCalledWith('c1', expect.objectContaining({ locationId: null, status: 'played', participantIds: [] }));
    });

    it('shows the API message if saving fails, and stays on the form', async () => {
      const { fixture, page } = await render({ sessio: 's3' });
      service.create.mockRejectedValue(
        new HttpErrorResponse({ status: 400, error: { error: 'El lloc ha de ser una localització de la campanya, no arxivada' } }),
      );

      type(page, 'Emboscada');
      choose(selects(page).type, 'combat');
      await submit(fixture, page);

      expect(page.querySelector('[role="alert"]')?.textContent).toBe(
        'El lloc ha de ser una localització de la campanya, no arxivada',
      );
      expect(navigate).not.toHaveBeenCalled();
    });

    it('goes back to the session it came from, or to the encounter list', async () => {
      const fromSession = await render({ sessio: 's3' });
      expect(fromSession.page.querySelector('.tornar')?.getAttribute('href')).toBe('/c/c1/diari/s3');
      TestBed.resetTestingModule();

      const fromNowhere = await render();
      expect(fromNowhere.page.querySelector('.tornar')?.getAttribute('href')).toBe('/c/c1/encontres');
    });
  });

  describe('edit', () => {
    const ARXIVATS: Encounter = {
      ...EMBOSCADA,
      sessionId: 's2',
      location: { id: 'e8', type: 'location', name: 'La torre caiguda', archivedAt: '2026-11-30T10:00:00Z', isSecret: false },
      participants: [
        { id: 'e2', type: 'npc', name: 'Brugal el Vell', archivedAt: null, isSecret: false },
        { id: 'e9', type: 'npc', name: 'L’ermità', archivedAt: '2026-11-30T10:00:00Z', isSecret: false },
      ],
    };

    it('fills the form with the encounter as it is now', async () => {
      const { page } = await render({ encounterId: 'en1' });

      expect(service.get).toHaveBeenCalledWith('c1', 'en1');
      expect(page.querySelector('h1')?.textContent).toBe('Edita l’encontre');
      expect(page.querySelector<HTMLInputElement>('app-field input')?.value).toBe('Emboscada al pont');
      expect(selects(page).type.value).toBe('combat');
      expect(selects(page).sessionId.value).toBe('s3');
      expect(selects(page).locationId.value).toBe('e1');
      expect(checkboxes(page).map((c) => c.checked)).toEqual([true, true]);
      expect(page.querySelector('textarea')?.value).toBe('Els bandits surten de la boira.\nSón sis.');
    });

    it('keeps the archived location and participants it already had, and its cancelled session (HU-35)', async () => {
      const { page } = await render({ encounterId: 'en1', get: vi.fn().mockResolvedValue(ARXIVATS) });

      expect(options(selects(page).sessionId)).toContain('Sessió 2 · Sessió 2');
      expect(options(selects(page).locationId)).toContain('La torre caiguda (arxivada)');
      expect(selects(page).locationId.value).toBe('e8');
      expect(checkboxLabels(page)).toEqual(['Brugal el Vell', 'La Mà Negra (secreta)', 'L’ermità (arxivada)']);
      expect(checkboxes(page).map((c) => c.checked)).toEqual([true, false, true]);
    });

    it('saves the changes and goes to the session where the encounter is now (HU-25)', async () => {
      const { fixture, page } = await render({ encounterId: 'en1', get: vi.fn().mockResolvedValue(ARXIVATS) });

      choose(selects(page).sessionId, 's4');
      await submit(fixture, page);

      expect(service.update).toHaveBeenCalledWith(
        'c1',
        'en1',
        expect.objectContaining({ sessionId: 's4', locationId: 'e8', participantIds: ['e2', 'e9'] }),
      );
      expect(navigate).toHaveBeenCalledWith(['/c', 'c1', 'diari', 's4']);
      expect(page.querySelector('.tornar')?.getAttribute('href')).toBe('/c/c1/diari/s2');
    });

    it('says the encounter does not exist (404), or shows the API message for other errors', async () => {
      const notFound = await render({
        encounterId: 'en1',
        get: vi.fn().mockRejectedValue(new HttpErrorResponse({ status: 404 })),
      });
      expect(notFound.page.querySelector('[role="alert"]')?.textContent).toBe('Aquest encontre no existeix.');
      expect(notFound.page.querySelector('form')).toBeNull();
      TestBed.resetTestingModule();

      const failed = await render({
        encounterId: 'en1',
        get: vi.fn().mockRejectedValue(new HttpErrorResponse({ status: 500 })),
      });
      expect(failed.page.querySelector('[role="alert"]')?.textContent).toContain('No s’ha pogut carregar l’encontre');
    });
  });
});
