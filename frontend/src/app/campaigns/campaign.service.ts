import { HttpClient, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Campaign, CampaignChanges, NewCampaign, Member, CampaignDetail } from './campaign.model';

@Service()
export class CampaignService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/campaigns`;

  list() {
    return httpResource<Campaign[]>(() => this.url, { defaultValue: [] });
  }

  get(id: string): Promise<CampaignDetail> {
    return firstValueFrom(this.http.get<CampaignDetail>(`${this.url}/${id}`));
  }

  create(campaign: NewCampaign): Promise<Campaign> {
    return firstValueFrom(this.http.post<Campaign>(this.url, campaign));
  }

  join(code: string): Promise<Campaign> {
    return firstValueFrom(this.http.post<Campaign>(`${this.url}/join`, { code }));
  }

  update(id: string, changes: CampaignChanges): Promise<CampaignDetail> {
    return firstValueFrom(this.http.patch<CampaignDetail>(`${this.url}/${id}`, changes));
  }

  archive(id: string): Promise<CampaignDetail> {
    return firstValueFrom(this.http.post<CampaignDetail>(`${this.url}/${id}/archive`, {}));
  }

  unarchive(id: string): Promise<CampaignDetail> {
    return firstValueFrom(this.http.post<CampaignDetail>(`${this.url}/${id}/unarchive`, {}));
  }

  async regenerateInviteCode(id: string): Promise<string> {
    const { inviteCode } = await firstValueFrom(
      this.http.post<{ inviteCode: string }>(`${this.url}/${id}/invite-code`, {}),
    );
    return inviteCode;
  }

  members(id: () => string | undefined) {
    return httpResource<Member[]>(
      () => {
        const campaignId = id();
        return campaignId ? `${this.url}/${campaignId}/members` : undefined;
      },
      { defaultValue: [] },
    );
  }

  removeMember(id: string, userId: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.url}/${id}/members/${userId}`));
  }
}