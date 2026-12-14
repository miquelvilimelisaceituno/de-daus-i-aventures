import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Encounter, EncounterFilters } from '../encounter.model';
import { EncounterService } from '../encounter.service';
import { EMBOSCADA, fakeResource, FUGIDA, TAVERNA } from '../testing/fake-resource';
import { SessionEncounters } from './session-encounters';

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('SessionEncounters', () => {
  type Mock = ReturnType<typeof vi.fn>;
  let service: { list: Mock; update: Mock; reorder: Mock; remove: Mock };
  let resource: ReturnType<typeof fakeResource<Encounter[]>>;
  let confirmSpy: ReturnType<typeof vi.spyOn>;

  function render({
    encounters = [EMBOSCADA, TAVERNA, FUGIDA],
    canManage = true,
    cancelled = false,
    isLoading = false,
    error = undefined as unknown,
  } = {}) {
    resource = fakeResource(encounters, { isLoading, error });
    service = {
      list: vi.fn().mockReturnValue(resource),
      update: vi.fn().mockImplementation((_c: string, id: string, changes: Partial<Encounter>) =>
        Promise.resolve({ ...encounters.find((e) => e.id === id)!, ...changes }),
      ),
      reorder: vi.fn().mockImplementation((_c: string, _s: string, ids: string[]) =>
        Promise.resolve(ids.map((id) => encounters.find((e) => e.id === id)!)),
      ),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }) } },
        { provide: EncounterService, useValue: service },
      ],
    });
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(SessionEncounters);
    fixture.componentRef.setInput('sessionId', 's3');
    fixture.componentRef.setInput('canManage', canManage);
    fixture.componentRef.setInput('cancelled', cancelled);
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => vi.restoreAllMocks());

  const titles = (page: HTMLElement) => [...page.querySelectorAll('h3')].map((h) => h.textContent);
  const buttons = (page: HTMLElement, text: string) =>
    [...page.querySelectorAll<HTMLButtonElement>('button')].filter(
      (b) => b.textContent?.includes(text) || b.getAttribute('aria-label')?.includes(text),
    );

  async function click(fixture: { detectChanges(): void }, button: HTMLButtonElement) {
    button.click();
    await settle();
    fixture.detectChanges();
  }

  it('asks only for the encounters of this session and shows them in order', () => {
    const { page } = render();

    const [campaignId, filters] = service.list.mock.calls[0] as [() => string, () => EncounterFilters];
    expect(campaignId()).toBe('c1');
    expect(filters()).toEqual({ sessionId: 's3' });
    expect(titles(page)).toEqual(['Emboscada al pont', 'La taverna', 'Fugida']);
  });

  it('the master gets a link to add an encounter to this session', () => {
    const { page } = render();

    const link = [...page.querySelectorAll('a')].find((a) => a.textContent?.includes('Nou encontre'));
    expect(link?.getAttribute('href')).toBe('/c/c1/encontres/nou?sessio=s3');
    expect(page.querySelector('a[href="/c/c1/encontres/en1/editar"]')).not.toBeNull();
  });

  it('a cancelled session does not admit new encounters (decision A), but they can still be managed', () => {
    const { page } = render({ cancelled: true });

    expect([...page.querySelectorAll('a')].some((a) => a.textContent?.includes('Nou encontre'))).toBe(false);
    expect(page.querySelector('a[href="/c/c1/encontres/en1/editar"]')).not.toBeNull();
  });

  it('a player (or an archived campaign) gets no actions', () => {
    const { page } = render({ canManage: false });

    expect(page.querySelectorAll('button').length).toBe(0);
    // El títol de cada encontre sí que enllaça a la seva pàgina; el que no hi ha és «Edita» ni «Nou encontre».
    expect(page.querySelector('a[href*="/editar"], a[href*="/encontres/nou"]')).toBeNull();
  });

  it('marks a planned encounter as played and the other way round', async () => {
    const { fixture, page } = render();

    await click(fixture, buttons(page, 'Marca’l com a jugat')[0]);
    expect(service.update).toHaveBeenCalledWith('c1', 'en1', { status: 'played' });
    expect(resource.value()[0].status).toBe('played');

    await click(fixture, buttons(page, 'Torna’l a planificat')[0]);
    expect(service.update).toHaveBeenLastCalledWith('c1', 'en1', { status: 'planned' });
  });

  it('moves an encounter down and up with the order the API returns (HU-22)', async () => {
    const { fixture, page } = render();

    await click(fixture, buttons(page, 'Baixa «Emboscada al pont»')[0]);
    expect(service.reorder).toHaveBeenCalledWith('c1', 's3', ['en2', 'en1', 'en3']);
    expect(titles(page)).toEqual(['La taverna', 'Emboscada al pont', 'Fugida']);

    await click(fixture, buttons(page, 'Puja «Fugida»')[0]);
    expect(service.reorder).toHaveBeenLastCalledWith('c1', 's3', ['en2', 'en3', 'en1']);
  });

  it('the first one cannot go up and the last one cannot go down', () => {
    const { page } = render();

    expect(buttons(page, 'Puja «Emboscada al pont»')[0].disabled).toBe(true);
    expect(buttons(page, 'Baixa «Fugida»')[0].disabled).toBe(true);
    expect(buttons(page, 'Baixa «Emboscada al pont»')[0].disabled).toBe(false);
  });

  it('deletes an encounter after confirming, and nothing if the master says no', async () => {
    const { fixture, page } = render();

    confirmSpy.mockReturnValueOnce(false);
    await click(fixture, buttons(page, 'Elimina')[1]);
    expect(service.remove).not.toHaveBeenCalled();

    await click(fixture, buttons(page, 'Elimina')[1]);
    expect(confirmSpy).toHaveBeenLastCalledWith('Segur que vols eliminar l’encontre «La taverna»?');
    expect(service.remove).toHaveBeenCalledWith('c1', 'en2');
    expect(titles(page)).toEqual(['Emboscada al pont', 'Fugida']);
  });

  it('shows the API message when an action fails', async () => {
    const { fixture, page } = render();
    service.remove.mockRejectedValue(
      new HttpErrorResponse({ status: 409, error: { error: 'La campanya està arxivada' } }),
    );

    await click(fixture, buttons(page, 'Elimina')[0]);

    expect(page.querySelector('[role="alert"]')?.textContent).toBe('La campanya està arxivada');
    expect(titles(page)).toHaveLength(3);
  });

  it('says so when there are no encounters, with a hint for the master', () => {
    expect(render({ encounters: [] }).page.querySelector('.buit')?.textContent?.trim()).toBe(
      'Encara no hi ha cap encontre. Afegeix el primer amb «Nou encontre».',
    );
    TestBed.resetTestingModule();
    expect(render({ encounters: [], canManage: false }).page.querySelector('.buit')?.textContent?.trim()).toBe(
      'Encara no hi ha cap encontre.',
    );
  });

  it('shows the loading state, and an error with a retry button', () => {
    expect(render({ isLoading: true }).page.textContent).toContain('Carregant…');
    TestBed.resetTestingModule();

    const { page } = render({ error: new Error('offline') });
    expect(page.querySelector('[role="alert"]')?.textContent).toBe('No s’han pogut carregar els encontres.');
    buttons(page, 'Torna-ho a provar')[0].click();
    expect(resource.reloads()).toBe(1);
  });
});
