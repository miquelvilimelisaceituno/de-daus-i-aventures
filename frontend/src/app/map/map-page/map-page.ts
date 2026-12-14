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

/** Els filtres de casella, a més dels tipus d'encontre (HU-64, HU-66). */
type Toggle = 'withoutEncounters' | 'revealed' | 'secret';

/**
 * Mapa de la campanya (/c/:id/mapa, F6): la imatge del màster amb Leaflet CRS.Simple, un pin per a cada
 * lloc (HU-60), els filtres (HU-64) i el camí recorregut (HU-66). Tota la pàgina, i Leaflet amb ella,
 * es carrega de forma diferida (D56).
 * El màster crea un lloc clicant el mapa, hi col·loca els que no tenen pin (HU-62), mou els pins
 * arrossegant-los i edita, treu del mapa o elimina un lloc des del popup (HU-63). L'alternativa amb
 * teclat és el formulari del lloc, amb la x i la y.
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
  private readonly confirmService = inject(ConfirmService);
  protected readonly context = inject(CampaignContext);
  private readonly entityService = inject(EntityService);
  private readonly encounterService = inject(EncounterService);
  private readonly imageLoader = inject(MapImageLoader);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly encounterTypes = ENCOUNTER_TYPES;
  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;

  /** El màster d'una campanya que no està arxivada: només ell pot canviar el mapa. */
  protected readonly canEdit = computed(() => this.context.isMaster() && !this.context.isArchived());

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
  /** Les localitzacions sense pin, per col·locar-les (HU-62). */
  protected readonly unpinned = computed(() => unpinnedLocations(this.locations.value()));
  /** El lloc sense pin que el màster ha triat: el pròxim clic al mapa el col·loca allà. */
  protected readonly placingId = signal('');
  protected readonly placing = computed(
    () => this.unpinned().find((location) => location.id === this.placingId()) ?? null,
  );
  private readonly byLocation = computed(() => playedByLocation(this.encounters.value()));
  protected readonly pins = computed(() => {
    const filters: MapFilters = { types: this.types(), ...this.toggles() };
    return visiblePins(this.pinned(), this.byLocation(), filters);
  });
  /** El camí no depèn dels filtres: sempre és el viatge sencer (HU-66). */
  protected readonly path = computed(() => travelledPath(this.encounters.value(), this.pinned()));

  protected readonly loadError = computed(() => !!this.locations.error() || !!this.encounters.error());
  protected readonly imageError = signal(false);
  /** L'error de l'última acció del màster (moure, col·locar, treure, eliminar), amb el missatge de l'API. */
  protected readonly actionError = signal<string | null>(null);
  protected readonly busy = signal(false);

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
      // Amb marge perquè un popup d'un pin de la vora de dalt pugui desplaçar el mapa i no quedi tallat.
      maxBounds: bounds.pad(0.5),
      attributionControl: false,
    });
    L.imageOverlay(url, bounds, { alt: 'Mapa de la campanya' }).addTo(map);
    map.fitBounds(bounds);
    map.on('click', (event) => this.mapClicked(event.latlng, size));
    // Els pins i el camí ja hi són: els dibuixa l'efecte de draw() en una capa que no es perd.
    this.layers.addTo(map);
    this.map = map;
  }

  /**
   * Clicar el mapa (només el màster): col·loca el lloc triat a «Llocs sense pin» o, si no n'hi ha
   * cap de triat, obre el formulari d'un lloc nou amb aquella posició (HU-62).
   */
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

  /** Arrossegar un pin (HU-63). Si l'API no ho accepta, el pin torna on era i es mostra el missatge. */
  private async moved(marker: L.Marker, location: PinnedLocation, size: ImageSize) {
    const { lat, lng } = marker.getLatLng();
    const ok = await this.run('No s’ha pogut moure el lloc. Torna-ho a provar', (cid) =>
      this.save(cid, location.id, toPercent(lat, lng, size)),
    );
    if (!ok) marker.setLatLng(toLatLng(location.mapX, location.mapY, size));
  }

  /** Treure un lloc del mapa: continua al compendi, sense pin (HU-63). */
  private removeFromMap(location: PinnedLocation) {
    return this.run('No s’ha pogut treure el lloc del mapa. Torna-ho a provar', (cid) =>
      this.save(cid, location.id, { mapX: null, mapY: null }),
    );
  }

  /** Eliminar un lloc (HU-63). Si surt al diari, l'API respon 409 «arxiva-la» i es mostra. */
  private async remove(location: PinnedLocation) {
    if (!(await this.confirmService.ask(`Segur que vols eliminar «${location.name}»? No es pot desfer.`, 'Elimina'))) return;
    return this.run('No s’ha pogut eliminar el lloc. Torna-ho a provar', async (cid) => {
      await this.entityService.remove(cid, location.id);
      this.locations.update((list) => list.filter((entity) => entity.id !== location.id));
    });
  }

  /** Desa la posició i posa el lloc actualitzat a la llista: els pins es redibuixen sols. */
  private async save(campaignId: string, id: string, position: { mapX: number | null; mapY: number | null }) {
    const updated = await this.entityService.update(campaignId, id, position);
    this.locations.update((list) => list.map((entity) => (entity.id === updated.id ? updated : entity)));
  }

  /** Una acció del màster: una sola alhora, i l'error de l'API a la vista. Retorna si ha anat bé. */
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
        // Leaflet fa el marcador enfocable (tabindex 0, role="button") i Intro obre el popup.
        keyboard: true,
        title: location.name,
        // Només el màster arrossega (HU-63).
        draggable,
        autoPan: true,
      })
        .bindPopup(() => this.popup(location), { autoPanPadding: [24, 24] })
        .on('dragend', (event) => this.moved(event.target as L.Marker, location, size))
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
    if (this.canEdit()) box.append(this.masterActions(location));
    return box;
  }

  /** Les accions del màster al popup (HU-63): editar el lloc, treure'l del mapa i eliminar-lo. */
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
    // A la pàgina de l'encontre, que ja enllaça a la seva sessió (prova final, 14/12).
    this.link(link, ['../encontres', encounter.id]);
    const type = document.createElement('span');
    type.className = 'popup-tipus';
    type.textContent = ` · ${this.typeLabels[encounter.type]}`;
    item.append(link, type);
    return item;
  }

  /** Un enllaç de dins de l'app en un element que ha creat Leaflet: href de debò i navegació d'Angular. */
  private link(anchor: HTMLAnchorElement, commands: string[], queryParams?: Record<string, string>) {
    const tree = this.router.createUrlTree(commands, { relativeTo: this.route, queryParams });
    anchor.href = this.router.serializeUrl(tree);
    anchor.addEventListener('click', (event) => {
      event.preventDefault();
      void this.router.navigateByUrl(tree);
    });
  }
}