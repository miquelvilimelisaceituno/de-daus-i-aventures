import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import * as L from 'leaflet';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Entity } from '../../compendium/entity.model';
import { EntityService } from '../../compendium/entity.service';
import { Encounter } from '../../diary/encounter.model';
import { EncounterService } from '../../diary/encounter.service';
import { fakeResource } from '../../diary/testing/fake-resource';
import { MapImageLoader } from '../map-image.service';
import { MapPage } from './map-page';

const MAP = 'https://exemple.cat/mapa.jpg';

/** Deixa acabar les promeses de l'API (les accions del màster no les espera whenStable). */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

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
  let update: ReturnType<typeof vi.fn>;
  let remove: ReturnType<typeof vi.fn>;

  afterEach(() => vi.restoreAllMocks());

  async function render({
    master = true,
    mapImageUrl = MAP as string | null,
    locations = LOCATIONS,
    encounters = ENCOUNTERS,
    imageFails = false,
    archived = false,
  } = {}) {
    entityList = vi.fn().mockReturnValue(fakeResource(locations));
    update = vi.fn().mockImplementation(async (_c: string, id: string, changes: Partial<Entity>) => ({
      ...locations.find((l) => l.id === id)!,
      ...changes,
    }));
    remove = vi.fn().mockResolvedValue(undefined);
    encounterList = vi.fn().mockReturnValue(fakeResource(encounters));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CampaignContext,
          useValue: {
            campaign: signal({ id: 'c1', mapImageUrl }),
            isMaster: signal(master),
            isArchived: signal(archived),
          },
        },
        { provide: EntityService, useValue: { list: entityList, update, remove } },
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
    expect(page(fixture).querySelector('.recompte')?.textContent).toContain('3 llocs al mapa');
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

  it('opening a pin shows its played encounters, with links to each encounter', async () => {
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
    expect(String(navigate.mock.calls[0][0])).toBe('/encontres/a');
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

  describe('managing the locations from the map (HU-62, HU-63)', () => {
    type Fixture = Awaited<ReturnType<typeof render>>;
    type Internals = { mapClicked(latlng: L.LatLng, size: object): void; layers: L.LayerGroup };
    const SIZE = { width: 1200, height: 600 };
    const internals = (fixture: Fixture) => fixture.componentInstance as unknown as Internals;
    /** Un clic al mapa, com el que Leaflet passa al component. [450, 600] és x 50 %, y 25 %. */
    async function clickMap(fixture: Fixture, lat = 450, lng = 600) {
      internals(fixture).mapClicked(L.latLng(lat, lng), SIZE);
      await settle();
      await fixture.whenStable();
    }
    const marker = (fixture: Fixture, name: string) =>
      internals(fixture)
        .layers.getLayers()
        .find((layer): layer is L.Marker => layer instanceof L.Marker && layer.options.title === name)!;
    async function openPopup(fixture: Fixture, index = 0) {
      page(fixture).querySelectorAll<HTMLElement>('.leaflet-marker-icon')[index].click();
      await fixture.whenStable();
      return page(fixture).querySelector<HTMLElement>('.popup')!;
    }
    const popupButton = (popup: HTMLElement, text: string) =>
      [...popup.querySelectorAll('button')].find((b) => b.textContent === text)!;

    it('clicking the map opens the form of a new location at that point', async () => {
      const fixture = await render();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await clickMap(fixture);

      expect(navigate).toHaveBeenCalledWith(['../compendi/nova'], {
        relativeTo: expect.anything(),
        queryParams: { tipus: 'location', x: 50, y: 25, tornar: 'mapa' },
      });
    });

    it('a player clicking the map does nothing', async () => {
      const fixture = await render({ master: false });
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

      await clickMap(fixture);

      expect(navigate).not.toHaveBeenCalled();
    });

    it('lists the locations without a pin; choosing one and clicking the map places it', async () => {
      const fixture = await render();
      const select = page(fixture).querySelector<HTMLSelectElement>('.camp-colocar select')!;
      expect([...select.options].map((o) => o.textContent?.trim())).toEqual([
        'Tria’n un per col·locar-lo',
        'La Cruïlla Ambre',
      ]);

      select.value = 'cruilla';
      select.dispatchEvent(new Event('change'));
      await fixture.whenStable();
      expect(page(fixture).textContent).toContain('Clica el mapa on vols posar «La Cruïlla Ambre»');

      await clickMap(fixture);

      expect(update).toHaveBeenCalledWith('c1', 'cruilla', { mapX: 50, mapY: 25 });
      expect(pins(fixture)).toContain('La Cruïlla Ambre');
      expect(page(fixture).querySelector('.camp-colocar')).toBeNull();
    });

    it('dragging a pin saves its new position', async () => {
      const fixture = await render();
      const zemni = marker(fixture, 'Planícies Zemnianes');
      expect(zemni.options.draggable).toBe(true);

      zemni.setLatLng([450, 600]).fire('dragend');
      await settle();
      await fixture.whenStable();

      expect(update).toHaveBeenCalledWith('c1', 'zemni', { mapX: 50, mapY: 25 });
    });

    it('if the API does not accept the move, the pin goes back and the message shows', async () => {
      const fixture = await render();
      update.mockRejectedValueOnce(new HttpErrorResponse({ status: 400, error: { error: 'Dades no vàlides' } }));
      const zemni = marker(fixture, 'Planícies Zemnianes');

      zemni.setLatLng([450, 600]).fire('dragend');
      await settle();
      await fixture.whenStable();

      expect(zemni.getLatLng()).toEqual(L.latLng(180, 360));
      expect(page(fixture).querySelector('[role="alert"]')?.textContent).toContain('Dades no vàlides');
    });

    it('a player cannot drag the pins and has no actions in the popup', async () => {
      const fixture = await render({ master: false });

      expect(marker(fixture, 'Planícies Zemnianes').options.draggable).toBe(false);
      expect((await openPopup(fixture)).querySelector('.popup-accions')).toBeNull();
      expect(page(fixture).querySelector('.eines')).toBeNull();
    });

    it('in an archived campaign, the master cannot change the map either', async () => {
      const fixture = await render({ archived: true });

      expect(marker(fixture, 'Planícies Zemnianes').options.draggable).toBe(false);
      expect(page(fixture).querySelector('.eines')).toBeNull();
    });

    it('the popup of the master links to the form, which goes back to the map', async () => {
      const fixture = await render();

      const edit = (await openPopup(fixture)).querySelector<HTMLAnchorElement>('.popup-accions a')!;

      expect(edit.textContent).toBe('Edita');
      expect(edit.getAttribute('href')).toBe('/compendi/zemni/editar?tornar=mapa');
    });

    it('«Treu del mapa» removes the pin, and the location goes back to the list without a pin', async () => {
      const fixture = await render();

      popupButton(await openPopup(fixture), 'Treu del mapa').click();
      await settle();
      await fixture.whenStable();

      expect(update).toHaveBeenCalledWith('c1', 'zemni', { mapX: null, mapY: null });
      expect(pins(fixture)).not.toContain('Planícies Zemnianes');
      const options = [...page(fixture).querySelectorAll('.camp-colocar option')].map((o) => o.textContent?.trim());
      expect(options).toContain('Planícies Zemnianes');
    });

    it('«Elimina» deletes the location after confirming', async () => {
      const fixture = await render();
      vi.spyOn(window, 'confirm').mockReturnValue(true);

      popupButton(await openPopup(fixture), 'Elimina').click();
      await settle();
      await fixture.whenStable();

      expect(remove).toHaveBeenCalledWith('c1', 'zemni');
      expect(pins(fixture)).not.toContain('Planícies Zemnianes');
    });

    it('deleting a location that appears in the diary shows the 409 «arxiva-la»', async () => {
      const fixture = await render();
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      remove.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 409, error: { error: "Surt al diari: arxiva-la en lloc d'eliminar-la" } }),
      );

      popupButton(await openPopup(fixture), 'Elimina').click();
      await settle();
      await fixture.whenStable();

      expect(page(fixture).querySelector('[role="alert"]')?.textContent).toContain('arxiva-la');
      expect(pins(fixture)).toContain('Planícies Zemnianes');
    });

    it('does not delete when the master cancels', async () => {
      const fixture = await render();
      vi.spyOn(window, 'confirm').mockReturnValue(false);

      popupButton(await openPopup(fixture), 'Elimina').click();
      await settle();
      await fixture.whenStable();

      expect(remove).not.toHaveBeenCalled();
    });
  });
});
