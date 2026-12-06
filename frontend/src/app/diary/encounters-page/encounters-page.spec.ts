import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Entity } from '../../compendium/entity.model';
import { EntityService } from '../../compendium/entity.service';
import { Encounter, EncounterFilters } from '../encounter.model';
import { EncounterService } from '../encounter.service';
import { Session } from '../session.model';
import { SessionService } from '../session.service';
import { EMBOSCADA, fakeResource, TAVERNA } from '../testing/fake-resource';
import { EncountersPage } from './encounters-page';

const SESSIONS: Session[] = [
  { id: 's3', number: 3, title: 'El pont de Ponent', summary: null, startsAt: '2026-11-28T17:00:00.000Z', endsAt: null, status: 'played' },
];
const ENTITIES: Entity[] = [
  { id: 'e1', type: 'location', name: 'El pont de Ponent', description: null, imageUrl: null, archivedAt: null },
  { id: 'e2', type: 'npc', name: 'Brugal el Vell', description: null, imageUrl: null, archivedAt: null },
];

describe('EncountersPage', () => {
  let resource: ReturnType<typeof fakeResource<Encounter[]>>;
  let filters: () => EncounterFilters;

  function render({ encounters = [EMBOSCADA, TAVERNA], master = true, isLoading = false, error = undefined as unknown } = {}) {
    resource = fakeResource(encounters, { isLoading, error });
    const list = vi.fn().mockImplementation((_campaignId: () => string, f: () => EncounterFilters) => {
      filters = f;
      return resource;
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }), isMaster: signal(master) } },
        { provide: EncounterService, useValue: { list } },
        { provide: SessionService, useValue: { list: () => fakeResource(SESSIONS) } },
        { provide: EntityService, useValue: { list: () => fakeResource(ENTITIES) } },
      ],
    });
    const fixture = TestBed.createComponent(EncountersPage);
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  const select = (page: HTMLElement, label: string) =>
    [...page.querySelectorAll('label.camp')].find((l) => l.textContent?.includes(label))?.querySelector('select');
  const chip = (page: HTMLElement, text: string) =>
    [...page.querySelectorAll<HTMLButtonElement>('.xip')].find((b) => b.textContent?.trim() === text)!;
  const options = (s: HTMLSelectElement) => [...s.options].map((o) => o.textContent?.trim());

  function choose(fixture: { detectChanges(): void }, s: HTMLSelectElement, value: string) {
    s.value = value;
    s.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('lists the encounters with their session, and how many there are', () => {
    const { page } = render();

    expect(page.querySelector('h2')?.textContent?.trim()).toBe('2 encontres');
    expect([...page.querySelectorAll('h3')].map((h) => h.textContent)).toEqual(['Emboscada al pont', 'La taverna']);
    expect(page.querySelectorAll('.sessio').length).toBe(2);
    expect(filters()).toEqual({ type: undefined, sessionId: '', locationId: '', participantId: '', status: undefined });
  });

  it('goes back to the diary of the campaign', async () => {
    const providers = [
      { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }), isMaster: signal(false) } },
      { provide: EncounterService, useValue: { list: () => fakeResource([]) } },
      { provide: SessionService, useValue: { list: () => fakeResource([]) } },
      { provide: EntityService, useValue: { list: () => fakeResource([]) } },
    ];
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'c/:id', children: [{ path: 'encontres', children: [{ path: '', component: EncountersPage }] }] }]),
        ...providers,
      ],
    });
    const harness = await RouterTestingHarness.create('/c/c1/encontres');

    expect((harness.routeNativeElement as HTMLElement).querySelector('.tornar')?.getAttribute('href')).toBe('/c/c1/diari');
  });

  it('filters by type with the chips (aria-pressed)', () => {
    const { fixture, page } = render();

    chip(page, 'Social').click();
    fixture.detectChanges();

    expect(filters().type).toBe('social');
    expect(chip(page, 'Social').getAttribute('aria-pressed')).toBe('true');
    expect(chip(page, 'Tots').getAttribute('aria-pressed')).toBe('false');
  });

  it('filters by session, location and participant, with the options it knows', () => {
    const { fixture, page } = render();

    expect(options(select(page, 'Sessió')!)).toEqual(['Totes', 'Sessió 3 · El pont de Ponent']);
    expect(options(select(page, 'Lloc')!)).toEqual(['Tots', 'El pont de Ponent']);
    expect(options(select(page, 'Participant')!)).toEqual(['Tots', 'Brugal el Vell']);

    choose(fixture, select(page, 'Sessió')!, 's3');
    choose(fixture, select(page, 'Lloc')!, 'e1');
    choose(fixture, select(page, 'Participant')!, 'e2');

    expect(filters()).toMatchObject({ sessionId: 's3', locationId: 'e1', participantId: 'e2' });
  });

  it('the status filter is only for the master', () => {
    const { fixture, page } = render();
    choose(fixture, select(page, 'Estat')!, 'planned');
    expect(filters().status).toBe('planned');
    TestBed.resetTestingModule();

    expect(select(render({ master: false }).page, 'Estat')).toBeUndefined();
  });

  it('clears all the filters at once', () => {
    const { fixture, page } = render();
    expect(page.textContent).not.toContain('Treu els filtres');

    chip(page, 'Combat').click();
    fixture.detectChanges();
    choose(fixture, select(page, 'Lloc')!, 'e1');
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Treu els filtres'))!.click();
    fixture.detectChanges();

    expect(filters()).toEqual({ type: undefined, sessionId: '', locationId: '', participantId: '', status: undefined });
    expect(page.textContent).not.toContain('Treu els filtres');
  });

  it('says so when nothing matches, or when there are no encounters yet', () => {
    const { fixture, page } = render({ encounters: [] });
    expect(page.querySelector('.buit')?.textContent).toBe('Encara no hi ha cap encontre.');

    chip(page, 'Combat').click();
    fixture.detectChanges();
    expect(page.querySelector('.buit')?.textContent).toBe('Cap encontre amb aquests filtres.');
    expect(page.querySelector('h2')?.textContent?.trim()).toBe('0 encontres');
  });

  it('says “1 encontre” in singular', () => {
    expect(render({ encounters: [TAVERNA] }).page.querySelector('h2')?.textContent?.trim()).toBe('1 encontre');
  });

  it('shows the loading state, and an error with a retry button', () => {
    expect(render({ isLoading: true }).page.textContent).toContain('Carregant…');
    TestBed.resetTestingModule();

    const { page } = render({ error: new Error('offline') });
    expect(page.querySelector('[role="alert"]')?.textContent).toBe('No s’han pogut carregar els encontres.');
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Torna-ho a provar'))!.click();
    expect(resource.reloads()).toBe(1);
  });
});
