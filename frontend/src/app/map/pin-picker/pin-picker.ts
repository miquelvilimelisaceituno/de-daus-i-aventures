import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { ImageSize, toLatLng, toPercent } from '../map-data';
import { MapImageLoader } from '../map-image.service';

/** Una posició al mapa, en percentatge de la imatge (com a l'API). */
export interface MapPin {
  mapX: number;
  mapY: number;
}

/**
 * Minimapa per marcar on és un lloc (HU-65): la imatge de la campanya amb un sol pin. Si és editable,
 * clicar-lo hi posa el pin i emet la posició; si no, només el mostra. El formulari d'encontre el
 * carrega amb @defer: Leaflet només es baixa quan cal.
 */
@Component({
  selector: 'app-pin-picker',
  styleUrl: './pin-picker.scss',
  templateUrl: './pin-picker.html',
  // El pin el crea Leaflet: sense encapsulació perquè els estils hi arribin (com a la pàgina del mapa).
  encapsulation: ViewEncapsulation.None,
})
export class PinPicker {
  private readonly imageLoader = inject(MapImageLoader);

  readonly imageUrl = input.required<string>();
  readonly pin = input<MapPin | null>(null);
  readonly editable = input(false);
  /** El nom del lloc, per a la descripció accessible del minimapa. */
  readonly name = input('');
  readonly picked = output<MapPin>();

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('mapa');
  private readonly size = signal<ImageSize | null>(null);
  protected readonly ratio = () => {
    const size = this.size();
    return size ? `${size.width} / ${size.height}` : null;
  };
  protected readonly label = () =>
    this.editable() ? `Mapa per situar ${this.name()}: clica on és` : `${this.name()} al mapa`;

  private map: L.Map | null = null;
  private readonly layer = L.layerGroup();

  constructor() {
    effect(() => {
      const url = this.imageUrl();
      this.size.set(null);
      this.imageLoader.size(url).then(
        (size) => this.imageUrl() === url && this.size.set(size),
        () => undefined,
      );
    });

    afterRenderEffect(() => {
      const size = this.size();
      if (size) this.createMap(this.container().nativeElement, this.imageUrl(), size);
    });

    // El pin: es torna a dibuixar quan canvia.
    effect(() => {
      const pin = this.pin();
      const size = this.size();
      this.layer.clearLayers();
      if (!pin || !size) return;
      L.marker(toLatLng(pin.mapX, pin.mapY, size), {
        icon: L.divIcon({
          className: 'pin',
          html: '<span aria-hidden="true"></span>',
          iconSize: [24, 24],
          iconAnchor: [12, 24],
        }),
        keyboard: false,
        interactive: false,
      }).addTo(this.layer);
    });

    inject(DestroyRef).onDestroy(() => this.map?.remove());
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
    L.imageOverlay(url, bounds, { alt: '' }).addTo(map);
    map.fitBounds(bounds);
    map.on('click', (event) => this.clicked(event.latlng, size));
    this.layer.addTo(map);
    this.map = map;
  }

  /** Clicar el minimapa: només si és editable. */
  clicked(latlng: L.LatLng, size: ImageSize) {
    if (!this.editable()) return;
    this.picked.emit(toPercent(latlng.lat, latlng.lng, size));
  }
}