import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';

@Component({
  imports: [RouterLink],
  selector: 'app-ideas-bubble',
  styleUrl: './ideas-bubble.scss',
  templateUrl: './ideas-bubble.html',
})
export class IdeasBubble {
  private readonly context = inject(CampaignContext);
  protected readonly link = computed(() => ['/c', this.context.campaign()?.id ?? '', 'idees']);
}