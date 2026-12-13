import { Component, input } from '@angular/core';

/**
 * Indicador de càrrega comú (D64): un d20 que gira i el text, en un `role="status"` perquè
 * el lector de pantalla l'anunciï. Amb `prefers-reduced-motion`, el d20 queda quiet.
 */
@Component({
  imports: [],
  selector: 'app-loading',
  styleUrl: './loading.scss',
  templateUrl: './loading.html',
})
export class Loading {
  readonly text = input('Carregant…');
}