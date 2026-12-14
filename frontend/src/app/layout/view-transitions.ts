import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

export function pagePath(root: ActivatedRouteSnapshot): string {
  let deepest = root;
  while (deepest.firstChild) deepest = deepest.firstChild;
  return deepest.pathFromRoot.flatMap((route) => route.url.map((segment) => segment.path)).join('/');
}

export function skipSamePageTransition({ transition, from, to }: ViewTransitionInfo): void {
  if (pagePath(from) === pagePath(to)) transition.skipTransition();
}