import { HttpClient, HttpParams, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Entity, EntityData, EntityFilters } from './entity.model';

@Service()
export class EntityService {
  private readonly http = inject(HttpClient);

  private url(campaignId: string, rest = '') {
    return `${environment.apiUrl}/campaigns/${campaignId}/entities${rest}`;
  }

  list(campaignId: () => string | undefined, filters: () => EntityFilters) {
    return httpResource<Entity[]>(
      () => {
        const id = campaignId();
        if (!id) return undefined;
        const { type, q, archived } = filters();
        let params = new HttpParams();
        if (type) params = params.set('type', type);
        if (q?.trim()) params = params.set('q', q.trim());
        if (archived) params = params.set('archived', 'true');
        return { url: this.url(id), params };
      },
      { defaultValue: [] },
    );
  }

  get(campaignId: string, id: string): Promise<Entity> {
    return firstValueFrom(this.http.get<Entity>(this.url(campaignId, `/${id}`)));
  }

  create(campaignId: string, data: EntityData): Promise<Entity> {
    return firstValueFrom(this.http.post<Entity>(this.url(campaignId), data));
  }

  update(campaignId: string, id: string, changes: Partial<EntityData>): Promise<Entity> {
    return firstValueFrom(this.http.patch<Entity>(this.url(campaignId, `/${id}`), changes));
  }

  remove(campaignId: string, id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(this.url(campaignId, `/${id}`)));
  }

  reveal(campaignId: string, id: string): Promise<Entity> {
    return this.action(campaignId, id, 'reveal');
  }

  archive(campaignId: string, id: string): Promise<Entity> {
    return this.action(campaignId, id, 'archive');
  }

  unarchive(campaignId: string, id: string): Promise<Entity> {
    return this.action(campaignId, id, 'unarchive');
  }

  private action(campaignId: string, id: string, verb: string): Promise<Entity> {
    return firstValueFrom(this.http.post<Entity>(this.url(campaignId, `/${id}/${verb}`), {}));
  }
}