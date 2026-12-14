import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { CampaignContext } from './campaign-context.service';

export const campaignMemberGuard: CanActivateFn = async (route) => {
  const context = inject(CampaignContext);
  const router = inject(Router);
  const id = campaignIdFrom(route);

  try {
    if (id && (await context.load(id))) return true;
  } catch {
  }
  return router.createUrlTree(['/campanyes']);
};

export function campaignIdFrom(route: ActivatedRouteSnapshot): string | null {
  for (let r: ActivatedRouteSnapshot | null = route; r; r = r.parent) {
    const id = r.paramMap.get('id');
    if (id) return id;
  }
  return null;
}