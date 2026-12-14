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

function showsHeader(route: ActivatedRouteSnapshot): boolean {
  let deepest = route;
  while (deepest.firstChild) deepest = deepest.firstChild;
  return deepest.data['capcalera'] !== false;
}

export const SPLASH_FADE_MS = 250;

@Component({
  imports: [RouterOutlet, Header, ConfirmDialog],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);

  protected readonly showHeader = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => showsHeader(this.router.routerState.snapshot.root)),
    ),
    { initialValue: false },
  );

  constructor() {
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