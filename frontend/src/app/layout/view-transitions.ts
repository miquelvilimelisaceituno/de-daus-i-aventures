import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

/** El camí de la pàgina que mostra una navegació («c/123/mapa»), sense els paràmetres de consulta. */
export function pagePath(root: ActivatedRouteSnapshot): string {
  let deepest = root;
  while (deepest.firstChild) deepest = deepest.firstChild;
  return deepest.pathFromRoot.flatMap((route) => route.url.map((segment) => segment.path)).join('/');
}

/**
 * Transicions entre pàgines (D64): només quan es canvia de pàgina. Si només canvien els paràmetres
 * de consulta (filtres, «?data=») es queda a la mateixa pàgina, i el fos semblaria un parpelleig.
 */
export function skipSamePageTransition({ transition, from, to }: ViewTransitionInfo): void {
  if (pagePath(from) === pagePath(to)) transition.skipTransition();
}