import { HttpClient, HttpParams, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Session, SessionData, SessionFilters } from './session.model';

@Service()
export class SessionService {
  private readonly http = inject(HttpClient);

  private url(campaignId: string, rest = '') {
    return `${environment.apiUrl}/campaigns/${campaignId}/sessions${rest}`;
  }

  list(campaignId: () => string | undefined, filters: () => SessionFilters = () => ({})) {
    return httpResource<Session[]>(
      () => {
        const id = campaignId();
        if (!id) return undefined;
        const { status, from, to } = filters();
        let params = new HttpParams();
        if (status) params = params.set('status', status);
        if (from) params = params.set('from', from);
        if (to) params = params.set('to', to);
        return { url: this.url(id), params };
      },
      { defaultValue: [] },
    );
  }

  get(campaignId: string, id: string): Promise<Session> {
    return firstValueFrom(this.http.get<Session>(this.url(campaignId, `/${id}`)));
  }

  async nextNumber(campaignId: string): Promise<number> {
    const sessions = await firstValueFrom(this.http.get<Session[]>(this.url(campaignId)));
    return Math.max(0, ...sessions.map((s) => s.number)) + 1;
  }

  create(campaignId: string, data: SessionData): Promise<Session> {
    return firstValueFrom(this.http.post<Session>(this.url(campaignId), data));
  }

  update(
    campaignId: string,
    id: string,
    changes: Partial<SessionData> & { status?: 'scheduled' | 'played' },
  ): Promise<Session> {
    return firstValueFrom(this.http.patch<Session>(this.url(campaignId, `/${id}`), changes));
  }

  cancel(campaignId: string, id: string): Promise<Session> {
    return firstValueFrom(this.http.post<Session>(this.url(campaignId, `/${id}/cancel`), {}));
  }

  remove(campaignId: string, id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(this.url(campaignId, `/${id}`)));
  }
}