import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Header } from './layout/header/header';

/** La capçalera es mostra excepte a les rutes amb `data: { capcalera: false }` (login i registre, D64). */
function showsHeader(route: ActivatedRouteSnapshot): boolean {
  let deepest = route;
  while (deepest.firstChild) deepest = deepest.firstChild;
  return deepest.data['capcalera'] !== false;
}

@Component({
  imports: [RouterOutlet, Header],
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
}