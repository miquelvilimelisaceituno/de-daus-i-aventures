import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Idea } from './ideas.model';

@Service()
export class IdeasService {
  private readonly http = inject(HttpClient);

  private readonly saved = signal<Record<string, Idea[]>>({});

  last(campaignId: string | undefined): Idea[] {
    return campaignId ? (this.saved()[campaignId] ?? []) : [];
  }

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