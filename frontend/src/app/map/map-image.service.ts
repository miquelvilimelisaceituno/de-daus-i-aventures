import { Service } from '@angular/core';
import { ImageSize } from './map-data';

/**
 * La mida natural de la imatge del mapa. Leaflet la necessita per col·locar-la sense deformar-la
 * (map-data.ts). Va en un servei a part perquè als tests (jsdom) les imatges no es carreguen mai.
 */
@Service()
export class MapImageLoader {
  size(url: string): Promise<ImageSize> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error(`No s'ha pogut carregar ${url}`));
      image.src = url;
    });
  }
}