import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Idea } from './ideas.model';

/** Les idees de la IA per a la propera sessió: POST /api/campaigns/:cid/ideas (F7). */
@Service()
export class IdeasService {
  private readonly http = inject(HttpClient);

  /** Les últimes idees de cada campanya, mentre l'app està oberta (HU-70). Recarregar les esborra. */
  private readonly saved = signal<Record<string, Idea[]>>({});

  last(campaignId: string | undefined): Idea[] {
    return campaignId ? (this.saved()[campaignId] ?? []) : [];
  }

  /** Demana 3 idees. Un text buit no s'envia: l'API deixa triar a Claude. */
  async generate(campaignId: string, focus: string): Promise<Idea[]> {
    const text = focus.trim();
    const { ideas } = await firstValueFrom(
      this.http.post<{ ideas: Idea[] }>(
        `${environment.apiUrl}/campaigns/${campaignId}/ideas`,
        text ? { focus: text } : {},
      ),
    );
    this.saved.update((saved) => ({ ...saved, [campaignId]: ideas }));
    return ideas;
  }
}