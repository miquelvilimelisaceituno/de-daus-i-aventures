import { HttpClient, HttpParams, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Session, SessionData, SessionFilters } from './session.model';

/** Les sessions d'una campanya: /api/campaigns/:cid/sessions (F2; el calendari de F5 també). */
@Service()
export class SessionService {
  private readonly http = inject(HttpClient);

  private url(campaignId: string, rest = '') {
    return `${environment.apiUrl}/campaigns/${campaignId}/sessions${rest}`;
  }

  /**
   * La crònica (en ordre de número), que es torna a demanar sola quan canvien la campanya
   * o els filtres. Mentre no hi hagi campanya (undefined) no es fa cap petició.
   */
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

  /** El número que es proposa per a una sessió nova: l'últim + 1 (HU-20). */
  async nextNumber(campaignId: string): Promise<number> {
    const sessions = await firstValueFrom(this.http.get<Session[]>(this.url(campaignId)));
    return Math.max(0, ...sessions.map((s) => s.number)) + 1;
  }

  /** Crear (màster, HU-20). Sempre queda programada. */
  create(campaignId: string, data: SessionData): Promise<Session> {
    return firstValueFrom(this.http.post<Session>(this.url(campaignId), data));
  }

  /** Editar (màster). L'estat només passa entre programada i jugada. */
  update(
    campaignId: string,
    id: string,
    changes: Partial<SessionData> & { status?: 'scheduled' | 'played' },
  ): Promise<Session> {
    return firstValueFrom(this.http.patch<Session>(this.url(campaignId, `/${id}`), changes));
  }

  /** Cancel·lar (HU-25): no esborra res. */
  cancel(campaignId: string, id: string): Promise<Session> {
    return firstValueFrom(this.http.post<Session>(this.url(campaignId, `/${id}/cancel`), {}));
  }

  /** Eliminar: amb encontres jugats, l'API respon 409 «cancel·la-la en lloc d'eliminar-la». */
  remove(campaignId: string, id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(this.url(campaignId, `/${id}`)));
  }
}