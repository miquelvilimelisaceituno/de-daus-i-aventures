import { HttpErrorResponse } from '@angular/common/http';
import { Service, computed, inject, signal } from '@angular/core';
import { CampaignDetail } from './campaign.model';
import { CampaignService } from './campaign.service';

@Service()
export class CampaignContext {
  private readonly campaignService = inject(CampaignService);

  private readonly _campaign = signal<CampaignDetail | null>(null);
  readonly campaign = this._campaign.asReadonly();
  readonly isMaster = computed(() => this._campaign()?.role === 'master');
  readonly isArchived = computed(() => this._campaign()?.archivedAt != null);

  private requestedId: string | null = null;
  private inFlight: Promise<boolean> | null = null;

  load(id: string): Promise<boolean> {
    if (this.requestedId === id && this.inFlight) return this.inFlight;

    this.requestedId = id;
    const request = this.fetch(id);
    this.inFlight = request;
    const clear = () => {
      if (this.inFlight === request) this.inFlight = null;
    };
    request.then(clear, clear);
    return request;
  }

  ensure(id: string): Promise<boolean> {
    return this._campaign()?.id === id ? Promise.resolve(true) : this.load(id);
  }

  patch(changes: Partial<CampaignDetail>): void {
    this._campaign.update((campaign) => (campaign ? { ...campaign, ...changes } : campaign));
  }

  clear(): void {
    this.requestedId = null;
    this._campaign.set(null);
  }

  private async fetch(id: string): Promise<boolean> {
    try {
      const campaign = await this.campaignService.get(id);
      if (this.requestedId === id) this._campaign.set(campaign);
      return true;
    } catch (error) {
      if (error instanceof HttpErrorResponse && (error.status === 403 || error.status === 404)) {
        if (this.requestedId === id) this._campaign.set(null);
        return false;
      }
      throw error;
    }
  }
}