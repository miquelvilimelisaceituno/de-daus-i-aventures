import { HttpParams, httpResource } from '@angular/common/http';
import { Service } from '@angular/core';
import { environment } from '../../environments/environment';
import { Stats, StatsFilters } from './stats.model';

/** Les estadístiques d'una campanya: /api/campaigns/:cid/stats (F8). */
@Service()
export class StatsService {
  /**
   * Els recomptes, que es tornen a demanar sols quan canvien la campanya o l'interval.
   * Mentre no hi hagi campanya (undefined) no es fa cap petició.
   */
  get(campaignId: () => string | undefined, filters: () => StatsFilters = () => ({})) {
    return httpResource<Stats>(() => {
      const id = campaignId();
      if (!id) return undefined;
      const { fromSession, toSession } = filters();
      let params = new HttpParams();
      if (fromSession) params = params.set('fromSession', fromSession);
      if (toSession) params = params.set('toSession', toSession);
      return { url: `${environment.apiUrl}/campaigns/${id}/stats`, params };
    });
  }
}