import { Component, DOCUMENT, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRouteSnapshot,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  Router,
  RouterOutlet,
} from '@angular/router';
import { filter, map, take } from 'rxjs';
import { Header } from './layout/header/header';
import { ConfirmDialog } from './shared/ui/confirm-dialog/confirm-dialog';

/** La capçalera es mostra excepte a les rutes amb `data: { capcalera: false }` (login i registre, D64). */
function showsHeader(route: ActivatedRouteSnapshot): boolean {
  let deepest = route;
  while (deepest.firstChild) deepest = deepest.firstChild;
  return deepest.data['capcalera'] !== false;
}

/** El que dura el fos de la pantalla de benvinguda (index.html); després es treu del DOM. */
export const SPLASH_FADE_MS = 250;

@Component({
  imports: [RouterOutlet, Header, ConfirmDialog],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);

  // Fins a la primera navegació no hi ha cap pàgina: tampoc capçalera (evita que surti un instant al login).
  protected readonly showHeader = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => showsHeader(this.router.routerState.snapshot.root)),
    ),
    { initialValue: false },
  );

  constructor() {
    // La pantalla de benvinguda (D64) cobreix l'arrencada fins que hi ha la primera pàgina, o fins
    // que la navegació falla o es cancel·la sense anar enlloc (si no, la pantalla quedaria tapada).
    // Una cancel·lació per redirecció (el guard porta al login) no compta: ve una altra navegació.
    const document = inject(DOCUMENT);
    this.router.events
      .pipe(
        filter(
          (event) =>
            event instanceof NavigationEnd ||
            event instanceof NavigationError ||
            (event instanceof NavigationCancel && event.code !== NavigationCancellationCode.Redirect),
        ),
        take(1),
      )
      .subscribe(() => {
        const splash = document.getElementById('benvinguda');
        if (!splash) return;
        splash.classList.add('tancada');
        setTimeout(() => splash.remove(), SPLASH_FADE_MS);
      });
  }
}