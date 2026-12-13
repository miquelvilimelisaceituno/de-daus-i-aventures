import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';
import { pagePath, skipSamePageTransition } from './view-transitions';

/** Un arbre de rutes fals: cada element és un nivell amb els seus segments. */
function snapshot(...levels: string[][]): ActivatedRouteSnapshot {
  const routes = levels.map((paths) => ({ url: paths.map((path) => ({ path })) }) as unknown as ActivatedRouteSnapshot);
  routes.forEach((route, i) => {
    Object.assign(route, { firstChild: routes[i + 1] ?? null, pathFromRoot: routes.slice(0, i + 1) });
  });
  return routes[0];
}

function transitionBetween(from: ActivatedRouteSnapshot, to: ActivatedRouteSnapshot) {
  const transition = { skipTransition: vi.fn() };
  skipSamePageTransition({ transition, from, to } as unknown as ViewTransitionInfo);
  return transition.skipTransition;
}

describe('view transitions', () => {
  it('builds the path of the deepest route', () => {
    expect(pagePath(snapshot([], ['c', '123'], ['mapa']))).toBe('c/123/mapa');
    expect(pagePath(snapshot([]))).toBe('');
  });

  it('keeps the transition when the page changes', () => {
    const skip = transitionBetween(snapshot([], ['c', '123'], ['diari']), snapshot([], ['c', '123'], ['mapa']));

    expect(skip).not.toHaveBeenCalled();
  });

  it('skips it when only the query parameters change (same page)', () => {
    const skip = transitionBetween(snapshot([], ['c', '123'], ['mapa']), snapshot([], ['c', '123'], ['mapa']));

    expect(skip).toHaveBeenCalled();
  });
});
