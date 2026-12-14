import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { EntityService } from '../../compendium/entity.service';
import { ENCOUNTER_TYPE_LABELS, ENCOUNTER_TYPES, Encounter, EncounterType } from '../../diary/encounter.model';
import { EncounterService } from '../../diary/encounter.service';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import {
  ImageSize,
  MapFilters,
  PinnedLocation,
  pinnedLocations,
  playedByLocation,
  toLatLng,
  toPercent,
  travelledPath,
  unpinnedLocations,
  visiblePins,
} from '../map-data';
import { MapImageLoader } from '../map-image.service';
import { ConfirmService } from '../../shared/ui/confirm-dialog/confirm.service';

type Toggle = 'withoutEncounters' | 'revealed' | 'secret';

@Component({
  imports: [RouterLink, Button],
  selector: 'app-map-page',
  styleUrl: './map-page.scss',
  templateUrl: './map-page.html',
  encapsulation: ViewEncapsulation.None,
})
export class MapPage {
  private readonly confirmService = inject(ConfirmService);
  protected readonly context = inject(CampaignContext);
  private readonly entityService = inject(EntityService);
  private readonly encounterService = inject(EncounterService);
  private readonly imageLoader = inject(MapImageLoader);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly encounterTypes = ENCOUNTER_TYPES;
  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;

  protected readonly canEdit = computed(() => this.context.isMaster() && !this.context.isArchived());

  protected readonly imageUrl = computed(() => this.context.campaign()?.mapImageUrl ?? null);
  private readonly campaignId = () => (this.imageUrl() ? this.context.campaign()?.id : undefined);

  protected readonly locations = this.entityService.list(this.campaignId, () => ({ type: 'location' }));
  protected readonly encounters = this.encounterService.list(this.campaignId, () =>
    this.context.isMaster() ? { status: 'played' } : {},
  );

  protected readonly types = signal<ReadonlySet<EncounterType>>(new Set(ENCOUNTER_TYPES));
  protected readonly toggles = signal<Record<Toggle, boolean>>({
    withoutEncounters: true,
    revealed: true,
    secret: true,
  });
  protected readonly showPath = signal(true);

  private readonly pinned = computed(() => pinnedLocations(this.locations.value()));
  protected readonly unpinned = computed(() => unpinnedLocations(this.locations.value()));
  protected readonly placingId = signal('');
  protected readonly placing = computed(
    () => this.unpinned().find((location) => location.id === this.placingId()) ?? null,
  );
  private readonly byLocation = computed(() => playedByLocation(this.encounters.value()));
  protected readonly pins = computed(() => {
    const filters: MapFilters = { types: this.types(), ...this.toggles() };
    return visiblePins(this.pinned(), this.byLocation(), filters);
  });
  protected readonly path = computed(() => travelledPath(this.encounters.value(), this.pinned()));

  protected readonly loadError = computed(() => !!this.locations.error() || !!this.encounters.error());
  protected readonly imageError = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly busy = signal(false);

  private readonly container = viewChild<ElementRef<HTMLElement>>('mapa');
  protected readonly size = signal<ImageSize | null>(null);
  private map: L.Map | null = null;
  private readonly layers = L.layerGroup();

  constructor() {
    effect(() => {
      const url = this.imageUrl();
      this.size.set(null);
      this.imageError.set(false);
      if (!url) return;
      this.imageLoader.size(url).then(
        (size) => this.imageUrl() === url && this.size.set(size),
        () => this.imageUrl() === url && this.imageError.set(true),
      );
    });

    afterRenderEffect(() => {
      const element = this.container()?.nativeElement;
      const size = this.size();
      const url = this.imageUrl();
      if (element && size && url) this.createMap(element, url, size);
    });

    effect(() => {
      const pins = this.pins();
      const path = this.showPath() ? this.path() : [];
      const size = this.size();
      const draggable = this.canEdit();
      if (size) this.draw(pins, path, size, draggable);
    });

    inject(DestroyRef).onDestroy(() => this.map?.remove());
  }

  protected toggleType(type: EncounterType, checked: boolean) {
    this.types.update((current) => {
      const next = new Set(current);
      if (checked) next.add(type);
      else next.delete(type);
      return next;
    });
  }

  protected toggle(name: Toggle, checked: boolean) {
    this.toggles.update((current) => ({ ...current, [name]: checked }));
  }

  private createMap(element: HTMLElement, url: string, size: ImageSize) {
    this.map?.remove();
    const bounds = L.latLngBounds([0, 0], [size.height, size.width]);
    const map = L.map(element, {
      crs: L.CRS.Simple,
      minZoom: -3,
      maxZoom: 2,
      zoomSnap: 0.25,
      maxBounds: bounds.pad(0.5),
      attributionControl: false,
    });
    L.imageOverlay(url, bounds, { alt: 'Mapa de la campanya' }).addTo(map);
    map.fitBounds(bounds);
    map.on('click', (event) => this.mapClicked(event.latlng, size));
    this.layers.addTo(map);
    this.map = map;
  }

  private mapClicked(latlng: L.LatLng, size: ImageSize) {
    if (!this.canEdit()) return;
    const position = toPercent(latlng.lat, latlng.lng, size);
    const placing = this.placing();
    if (placing) {
      void this.run('No s’ha pogut col·locar el lloc. Torna-ho a provar', async (cid) => {
        await this.save(cid, placing.id, position);
        this.placingId.set('');
      });
      return;
    }
    void this.router.navigate(['../compendi/nova'], {
      relativeTo: this.route,
      queryParams: { tipus: 'location', x: position.mapX, y: position.mapY, tornar: 'mapa' },
    });
  }

  private async moved(marker: L.Marker, location: PinnedLocation, size: ImageSize) {
    const { lat, lng } = marker.getLatLng();
    const ok = await this.run('No s’ha pogut moure el lloc. Torna-ho a provar', (cid) =>
      this.save(cid, location.id, toPercent(lat, lng, size)),
    );
    if (!ok) marker.setLatLng(toLatLng(location.mapX, location.mapY, size));
  }

  private removeFromMap(location: PinnedLocation) {
    return this.run('No s’ha pogut treure el lloc del mapa. Torna-ho a provar', (cid) =>
      this.save(cid, location.id, { mapX: null, mapY: null }),
    );
  }

  private async remove(location: PinnedLocation) {
    if (!(await this.confirmService.ask(`Segur que vols eliminar «${location.name}»? No es pot desfer.`, 'Elimina'))) return;
    return this.run('No s’ha pogut eliminar el lloc. Torna-ho a provar', async (cid) => {
      await this.entityService.remove(cid, location.id);
      this.locations.update((list) => list.filter((entity) => entity.id !== location.id));
    });
  }

  private async save(campaignId: string, id: string, position: { mapX: number | null; mapY: number | null }) {
    const updated = await this.entityService.update(campaignId, id, position);
    this.locations.update((list) => list.map((entity) => (entity.id === updated.id ? updated : entity)));
  }

  private async run(fallback: string, action: (campaignId: string) => Promise<void>): Promise<boolean> {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || this.busy()) return false;

    this.busy.set(true);
    this.actionError.set(null);
    try {
      await action(campaignId);
      return true;
    } catch (error) {
      this.actionError.set(apiErrorMessage(error, fallback));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  private draw(pins: PinnedLocation[], path: PinnedLocation[], size: ImageSize, draggable: boolean) {
    this.layers.clearLayers();
    if (path.length > 1) {
      L.polyline(
        path.map((location) => toLatLng(location.mapX, location.mapY, size)),
        { className: 'cami', interactive: false },
      ).addTo(this.layers);
    }
    for (const location of pins) {
      L.marker(toLatLng(location.mapX, location.mapY, size), {
        icon: L.divIcon({
          className: location.isSecret ? 'pin pin-secret' : 'pin',
          html: '<span aria-hidden="true"></span>',
          iconSize: [24, 24],
          iconAnchor: [12, 24],
          popupAnchor: [0, -24],
        }),
        keyboard: true,
        title: location.name,
        draggable,
        autoPan: true,
      })
        .bindPopup(() => this.popup(location), { autoPanPadding: [24, 24] })
        .on('dragend', (event) => this.moved(event.target as L.Marker, location, size))
        .addTo(this.layers);
    }
  }

  private popup(location: PinnedLocation): HTMLElement {
    const box = document.createElement('div');
    box.className = 'popup';

    const title = document.createElement('a');
    title.className = 'popup-titol';
    title.textContent = location.name;
    this.link(title, ['../compendi', location.id]);
    box.append(title);

    const encounters = this.byLocation().get(location.id) ?? [];
    if (encounters.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'popup-buit';
      empty.textContent = 'Encara no hi ha passat res.';
      box.append(empty);
    } else {
      const list = document.createElement('ul');
      for (const encounter of encounters) list.append(this.encounterItem(encounter));
      box.append(list);
    }
    if (this.canEdit()) box.append(this.masterActions(location));
    return box;
  }

  private masterActions(location: PinnedLocation): HTMLElement {
    const actions = document.createElement('div');
    actions.className = 'popup-accions';

    const edit = document.createElement('a');
    edit.textContent = 'Edita';
    this.link(edit, ['../compendi', location.id, 'editar'], { tornar: 'mapa' });

    const button = (text: string, action: () => unknown) => {
      const element = document.createElement('button');
      element.type = 'button';
      element.textContent = text;
      element.addEventListener('click', () => void action());
      return element;
    };
    actions.append(
      edit,
      button('Treu del mapa', () => this.removeFromMap(location)),
      button('Elimina', () => this.remove(location)),
    );
    return actions;
  }

  private encounterItem(encounter: Encounter): HTMLLIElement {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = `${encounter.session.number}. ${encounter.title}`;
    this.link(link, ['../encontres', encounter.id]);
    const type = document.createElement('span');
    type.className = 'popup-tipus';
    type.textContent = ` · ${this.typeLabels[encounter.type]}`;
    item.append(link, type);
    return item;
  }

  private link(anchor: HTMLAnchorElement, commands: string[], queryParams?: Record<string, string>) {
    const tree = this.router.createUrlTree(commands, { relativeTo: this.route, queryParams });
    anchor.href = this.router.serializeUrl(tree);
    anchor.addEventListener('click', (event) => {
      event.preventDefault();
      void this.router.navigateByUrl(tree);
    });
  }
}