import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Entity } from '../../compendium/entity.model';
import { EntityService } from '../../compendium/entity.service';
import { Encounter } from '../../diary/encounter.model';
import { EncounterService } from '../../diary/encounter.service';
import { fakeResource } from '../../diary/testing/fake-resource';
import { MapImageLoader } from '../map-image.service';
import { MapPage } from './map-page';

const MAP = 'https://exemple.cat/mapa.jpg';

const location = (
  id: string,
  name: string,
  pin: [number, number] | null,
  isSecret?: boolean,
): Entity => ({
  id,
  type: 'location',
  name,
  description: null,
  imageUrl: null,
  archivedAt: null,
  mapX: pin?.[0] ?? null,
  mapY: pin?.[1] ?? null,
  ...(isSecret === undefined ? {} : { isSecret }),
});

const LOCATIONS: Entity[] = [
  location('zemni', 'Planícies Zemnianes', [30, 70], false),
  location('crida', 'La Crida a l’Orgull', [35, 80], false),
  location('preso', 'La presó secreta', [60, 20], true),
  location('cruilla', 'La Cruïlla Ambre', null, false),
];

const encounter = (
  id: string,
  session: number,
  locationId: string,
  type: Encounter['type'],
): Encounter => ({
  id,
  sessionId: `s${session}`,
  session: { number: session, title: `Sessió ${session}` },
  position: 1,
  title: `Encontre ${id}`,
  type,
  description: null,
  status: 'played',
  location: { id: locationId, type: 'location', name: locationId, archivedAt: null },
  participants: [],
});

const ENCOUNTERS: Encounter[] = [
  encounter('a', 1, 'zemni', 'combat'),
  encounter('b', 2, 'crida', 'social'),
  encounter('c', 3, 'zemni', 'exploration'),
];

describe('MapPage', () => {
  let entityList: ReturnType<typeof vi.fn>;
  let encounterList: ReturnType<typeof vi.fn>;

  async function render({
    master = true,
    mapImageUrl = MAP as string | null,
    locations = LOCATIONS,
    encounters = ENCOUNTERS,
    imageFails = false,
  } = {}) {
    entityList = vi.fn().mockReturnValue(fakeResource(locations));
    encounterList = vi.fn().mockReturnValue(fakeResource(encounters));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CampaignContext,
          useValue: {
            campaign: signal({ id: 'c1', mapImageUrl }),
            isMaster: signal(master),
            isArchived: signal(false),
          },
        },
        { provide: EntityService, useValue: { list: entityList } },
        { provide: EncounterService, useValue: { list: encounterList } },
        {
          provide: MapImageLoader,
          useValue: {
            size: () =>
              imageFails
                ? Promise.reject(new Error('404'))
                : Promise.resolve({ width: 1200, height: 600 }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(MapPage);
    await fixture.whenStable();
    await fixture.whenStable();
    return fixture;
  }

  const page = (fixture: { nativeElement: unknown }) => fixture.nativeElement as HTMLElement;
  const pins = (fixture: { nativeElement: unknown }) =>
    [...page(fixture).querySelectorAll<HTMLElement>('.leaflet-marker-icon')].map(
      (pin) => pin.title,
    );
  const path = (fixture: { nativeElement: unknown }) => page(fixture).querySelector('path.cami');
  const box = (fixture: { nativeElement: unknown }, label: string) =>
    [...page(fixture).querySelectorAll('label')]
      .find((l) => l.textContent?.trim() === label)!
      .querySelector('input')!;

  async function click(fixture: Awaited<ReturnType<typeof render>>, label: string) {
    box(fixture, label).click();
    await fixture.whenStable();
  }

  it('without a map image, shows the empty state and the master a link to the configuration', async () => {
    const fixture = await render({ mapImageUrl: null });

    expect(page(fixture).textContent).toContain('Aquesta campanya encara no té mapa');
    expect(page(fixture).querySelector('a[href$="/config"]')?.textContent).toContain(
      'Tria la imatge del mapa',
    );
    expect(page(fixture).querySelector('.mapa')).toBeNull();
    expect(entityList.mock.calls[0][0]()).toBeUndefined();
  });

  it('a player without a map image does not get the link', async () => {
    const fixture = await render({ master: false, mapImageUrl: null });

    expect(page(fixture).querySelector('a[href$="/config"]')).toBeNull();
  });

  it('asks for the locations, and the master only for the played encounters', async () => {
    await render();

    expect(entityList.mock.calls[0][0]()).toBe('c1');
    expect(entityList.mock.calls[0][1]()).toEqual({ type: 'location' });
    expect(encounterList.mock.calls[0][1]()).toEqual({ status: 'played' });
  });

  it('a player asks for the encounters without filters: the API only sends the played ones', async () => {
    await render({ master: false });

    expect(encounterList.mock.calls[0][1]()).toEqual({});
  });

  it('shows a pin for every location on the map, with its name (HU-60)', async () => {
    const fixture = await render();

    expect(pins(fixture)).toEqual([
      'Planícies Zemnianes',
      'La Crida a l’Orgull',
      'La presó secreta',
    ]);
    expect(page(fixture).querySelector('.ajuda')?.textContent).toContain('3 llocs al mapa');
  });

  it('the pins can be reached with the keyboard', async () => {
    const fixture = await render();

    const pin = page(fixture).querySelector<HTMLElement>('.leaflet-marker-icon')!;
    expect(pin.tabIndex).toBe(0);
    expect(pin.getAttribute('role')).toBe('button');
  });

  it('marks the secret locations for the master', async () => {
    const fixture = await render();

    const secret = page(fixture).querySelectorAll('.pin-secret');
    expect(secret).toHaveLength(1);
    expect((secret[0] as HTMLElement).title).toBe('La presó secreta');
  });

  it('opening a pin shows its played encounters, with links to the session', async () => {
    const fixture = await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    page(fixture).querySelector<HTMLElement>('.leaflet-marker-icon')!.click();
    await fixture.whenStable();

    const popup = page(fixture).querySelector('.popup')!;
    expect(popup.querySelector('.popup-titol')?.textContent).toBe('Planícies Zemnianes');
    const links = [...popup.querySelectorAll('li a')].map((a) => a.textContent);
    expect(links).toEqual(['1. Encontre a', '3. Encontre c']);

    (popup.querySelector('li a') as HTMLElement).click();
    expect(navigate).toHaveBeenCalledOnce();
    expect(String(navigate.mock.calls[0][0])).toBe('/diari/s1');
  });

  it('a location without encounters says so in its popup', async () => {
    const fixture = await render();

    page(fixture).querySelectorAll<HTMLElement>('.leaflet-marker-icon')[2].click();
    await fixture.whenStable();

    expect(page(fixture).querySelector('.popup-buit')?.textContent).toContain(
      'Encara no hi ha passat res',
    );
  });

  it('filters the pins by encounter type (HU-64)', async () => {
    const fixture = await render();

    await click(fixture, 'Combat');
    await click(fixture, 'Exploració');
    await click(fixture, 'Sense encontres');

    expect(pins(fixture)).toEqual(['La Crida a l’Orgull']);
  });

  it('the master can hide the secret or the revealed locations; a player does not see these boxes', async () => {
    const fixture = await render();

    await click(fixture, 'Secrets');
    expect(pins(fixture)).not.toContain('La presó secreta');
    await click(fixture, 'Revelats');
    expect(pins(fixture)).toEqual([]);

    const player = await (TestBed.resetTestingModule(), render({ master: false }));
    const labels = [...page(player).querySelectorAll('label')].map((l) => l.textContent?.trim());
    expect(labels).not.toContain('Secrets');
    expect(labels).not.toContain('Revelats');
  });

  it('draws the travelled path, which does not follow the type filters (HU-66)', async () => {
    const fixture = await render();
    expect(path(fixture)).not.toBeNull();

    await click(fixture, 'Social');
    expect(path(fixture)).not.toBeNull();

    await click(fixture, 'Camí recorregut');
    expect(path(fixture)).toBeNull();
  });

  it('without two places to join, there is no path', async () => {
    const fixture = await render({ encounters: [encounter('a', 1, 'zemni', 'combat')] });

    expect(path(fixture)).toBeNull();
  });

  it('shows an error if the image does not load', async () => {
    const fixture = await render({ imageFails: true });

    expect(page(fixture).querySelector('[role="alert"]')?.textContent).toContain(
      'No s’ha pogut carregar la imatge',
    );
  });
});
