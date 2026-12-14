import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CampaignContext } from './campaign-context.service';
import { campaignIdFrom } from './campaign-member-guard';

export const masterGuard: CanActivateFn = async (route) => {
  const context = inject(CampaignContext);
  const router = inject(Router);
  const id = campaignIdFrom(route);
  if (!id) return router.createUrlTree(['/campanyes']);

  try {
    if ((await context.ensure(id)) && context.isMaster()) return true;
  } catch {
  }
  return router.createUrlTree(['/c', id]);
};