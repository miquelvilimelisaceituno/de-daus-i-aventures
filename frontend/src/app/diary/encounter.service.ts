import { HttpClient, HttpParams, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Encounter, EncounterData, EncounterFilters } from './encounter.model';

@Service()
export class EncounterService {
  private readonly http = inject(HttpClient);

  private url(campaignId: string, rest = '') {
    return `${environment.apiUrl}/campaigns/${campaignId}${rest}`;
  }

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

  appearances(campaignId: () => string | undefined, entityId: () => string) {
    return httpResource<Encounter[]>(
      () => {
        const id = campaignId();
        return id ? this.url(id, `/entities/${entityId()}/appearances`) : undefined;
      },
      { defaultValue: [] },
    );
  }

  get(campaignId: string, id: string): Promise<Encounter> {
    return firstValueFrom(this.http.get<Encounter>(this.url(campaignId, `/encounters/${id}`)));
  }

  create(campaignId: string, data: EncounterData): Promise<Encounter> {
    return firstValueFrom(this.http.post<Encounter>(this.url(campaignId, '/encounters'), data));
  }

  update(campaignId: string, id: string, changes: Partial<EncounterData>): Promise<Encounter> {
    return firstValueFrom(this.http.patch<Encounter>(this.url(campaignId, `/encounters/${id}`), changes));
  }

  remove(campaignId: string, id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(this.url(campaignId, `/encounters/${id}`)));
  }

  reorder(campaignId: string, sessionId: string, ids: string[]): Promise<Encounter[]> {
    return firstValueFrom(
      this.http.patch<Encounter[]>(this.url(campaignId, `/sessions/${sessionId}/encounters/order`), { ids }),
    );
  }
}