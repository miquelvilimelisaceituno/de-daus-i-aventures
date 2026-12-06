import { HttpClient, HttpParams, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Encounter, EncounterData, EncounterFilters } from './encounter.model';

/** Els encontres d'una campanya: /api/campaigns/:cid/encounters (F2). */
@Service()
export class EncounterService {
  private readonly http = inject(HttpClient);

  private url(campaignId: string, rest = '') {
    return `${environment.apiUrl}/campaigns/${campaignId}${rest}`;
  }

  /**
   * Els encontres en l'ordre de la crònica (sessió i posició), que es tornen a demanar sols quan
   * canvien la campanya o els filtres. Mentre no hi hagi campanya (undefined) no es fa cap petició.
   */
  list(campaignId: () => string | undefined, filters: () => EncounterFilters = () => ({})) {
    return httpResource<Encounter[]>(
      () => {
        const id = campaignId();
        if (!id) return undefined;
        let params = new HttpParams();
        for (const [key, value] of Object.entries(filters())) {
          if (value) params = params.set(key, value);
        }
        return { url: this.url(id, '/encounters'), params };
      },
      { defaultValue: [] },
    );
  }

  /** On surt una entitat: els encontres on és el lloc o un participant (HU-34). */
  appearances(campaignId: () => string | undefined, entityId: () => string) {
    return httpResource<Encounter[]>(
      () => {
        const id = campaignId();
        return id ? this.url(id, `/entities/${entityId()}/appearances`) : undefined;
      },
      { defaultValue: [] },
    );
  }

  /** Un encontre. Si és planificat i soc jugador → error 404. */
  get(campaignId: string, id: string): Promise<Encounter> {
    return firstValueFrom(this.http.get<Encounter>(this.url(campaignId, `/encounters/${id}`)));
  }

  /** Crear (màster, HU-21). Va al final de la sessió. */
  create(campaignId: string, data: EncounterData): Promise<Encounter> {
    return firstValueFrom(this.http.post<Encounter>(this.url(campaignId, '/encounters'), data));
  }

  /** Editar (màster). Un altre sessionId el mou al final d'aquella sessió (HU-25). */
  update(campaignId: string, id: string, changes: Partial<EncounterData>): Promise<Encounter> {
    return firstValueFrom(this.http.patch<Encounter>(this.url(campaignId, `/encounters/${id}`), changes));
  }

  remove(campaignId: string, id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(this.url(campaignId, `/encounters/${id}`)));
  }

  /** Nou ordre dels encontres d'una sessió (HU-22). Respon amb la llista ja reordenada. */
  reorder(campaignId: string, sessionId: string, ids: string[]): Promise<Encounter[]> {
    return firstValueFrom(
      this.http.patch<Encounter[]>(this.url(campaignId, `/sessions/${sessionId}/encounters/order`), { ids }),
    );
  }
}