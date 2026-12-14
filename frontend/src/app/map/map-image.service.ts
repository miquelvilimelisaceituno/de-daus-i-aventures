import { Service } from '@angular/core';
import { ImageSize } from './map-data';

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