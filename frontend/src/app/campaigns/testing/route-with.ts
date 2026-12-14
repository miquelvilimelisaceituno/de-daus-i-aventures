import { ActivatedRouteSnapshot, convertToParamMap } from '@angular/router';

export function routeWith(params: Record<string, string>, parent: ActivatedRouteSnapshot | null = null) {
  return { paramMap: convertToParamMap(params), parent } as unknown as ActivatedRouteSnapshot;
}