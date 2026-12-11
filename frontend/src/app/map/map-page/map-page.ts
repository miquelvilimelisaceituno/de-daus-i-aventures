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
import { Button } from '../../shared/ui/button/button';
import {
  ImageSize,
  MapFilters,
  PinnedLocation,
  pinnedLocations,
  playedByLocation,
  toLatLng,
  travelledPath,
  visiblePins,
} from '../map-data';
import { MapImageLoader } from '../map-image.service';

/** Els filtres de casella, a més dels tipus d'encontre (HU-64, HU-66). */
type Toggle = 'withoutEncounters' | 'revealed' | 'secret';

/**
 * Mapa de la campanya (/c/:id/mapa, F6): la imatge del màster amb Leaflet CRS.Simple, un pin per a cada
 * lloc (HU-60), els filtres (HU-64) i el camí recorregut (HU-66). Tota la pàgina, i Leaflet amb ella,
 * es carrega de forma diferida (D56).
 */
@Component({
  imports: [RouterLink, Button],
  selector: 'app-map-page',
  styleUrl: './map-page.scss',
  templateUrl: './map-page.html',
  // Els pins, el camí i el popup els crea Leaflet, no la plantilla: amb l'encapsulació per defecte
  // els estils no hi arribarien (com a FullCalendar, D56).
  encapsulation: ViewEncapsulation.None,
})
export class MapPage {
  protected readonly context = inject(CampaignContext);
  private readonly entityService = inject(EntityService);
  private readonly encounterService = inject(EncounterService);
  private readonly imageLoader = inject(MapImageLoader);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly encounterTypes = ENCOUNTER_TYPES;
  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;

  protected readonly imageUrl = computed(() => this.context.campaign()?.mapImageUrl ?? null);
  private readonly campaignId = () => (this.imageUrl() ? this.context.campaign()?.id : undefined);

  /** Les localitzacions (el jugador només rep les revelades) i els encontres jugats. */
  protected readonly locations = this.entityService.list(this.campaignId, () => ({ type: 'location' }));
  protected readonly encounters = this.encounterService.list(this.campaignId, () =>
    this.context.isMaster() ? { status: 'played' } : {},
  );

  /** Filtres: de primer, tot marcat. */
  protected readonly types = signal<ReadonlySet<EncounterType>>(new Set(ENCOUNTER_TYPES));
  protected readonly toggles = signal<Record<Toggle, boolean>>({
    withoutEncounters: true,
    revealed: true,
    secret: true,
  });
  protected readonly showPath = signal(true);

  private readonly pinned = computed(() => pinnedLocations(this.locations.value()));
  private readonly byLocation = computed(() => playedByLocation(this.encounters.value()));
  protected readonly pins = computed(() => {
    const filters: MapFilters = { types: this.types(), ...this.toggles() };
    return visiblePins(this.pinned(), this.byLocation(), filters);
  });
  /** El camí no depèn dels filtres: sempre és el viatge sencer (HU-66). */
  protected readonly path = computed(() => travelledPath(this.encounters.value(), this.pinned()));

  protected readonly loadError = computed(() => !!this.locations.error() || !!this.encounters.error());
  protected readonly imageError = signal(false);

  private readonly container = viewChild<ElementRef<HTMLElement>>('mapa');
  protected readonly size = signal<ImageSize | null>(null);
  private map: L.Map | null = null;
  private readonly layers = L.layerGroup();

  constructor() {
    // La mida de la imatge, cada cop que canvia l'adreça.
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

    // El mapa es crea quan ja hi ha el contenidor a la pàgina i se sap la mida de la imatge.
    // Després de pintar: el contenidor ja té l'alçada de la proporció de la imatge, i Leaflet la mesura.
    afterRenderEffect(() => {
      const element = this.container()?.nativeElement;
      const size = this.size();
      const url = this.imageUrl();
      if (element && size && url) this.createMap(element, url, size);
    });

    // Pins i camí: es redibuixen quan canvien les dades o els filtres.
    effect(() => {
      const pins = this.pins();
      const path = this.showPath() ? this.path() : [];
      const size = this.size();
      if (size) this.draw(pins, path, size);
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
      maxBounds: bounds.pad(0.1),
      attributionControl: false,
    });
    L.imageOverlay(url, bounds, { alt: 'Mapa de la campanya' }).addTo(map);
    map.fitBounds(bounds);
    // Els pins i el camí ja hi són: els dibuixa l'efecte de draw() en una capa que no es perd.
    this.layers.addTo(map);
    this.map = map;
  }

  private draw(pins: PinnedLocation[], path: PinnedLocation[], size: ImageSize) {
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
        // Leaflet fa el marcador enfocable (tabindex 0, role="button") i Intro obre el popup.
        keyboard: true,
        title: location.name,
      })
        .bindPopup(() => this.popup(location))
        .addTo(this.layers);
    }
  }

  /** El popup d'un lloc: el nom amb l'enllaç a la fitxa i els seus encontres jugats (HU-60). */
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
    return box;
  }

  private encounterItem(encounter: Encounter): HTMLLIElement {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = `${encounter.session.number}. ${encounter.title}`;
    this.link(link, ['../diari', encounter.sessionId]);
    const type = document.createElement('span');
    type.className = 'popup-tipus';
    type.textContent = ` · ${this.typeLabels[encounter.type]}`;
    item.append(link, type);
    return item;
  }

  /** Un enllaç de dins de l'app en un element que ha creat Leaflet: href de debò i navegació d'Angular. */
  private link(anchor: HTMLAnchorElement, commands: string[]) {
    const tree = this.router.createUrlTree(commands, { relativeTo: this.route });
    anchor.href = this.router.serializeUrl(tree);
    anchor.addEventListener('click', (event) => {
      event.preventDefault();
      void this.router.navigateByUrl(tree);
    });
  }
}