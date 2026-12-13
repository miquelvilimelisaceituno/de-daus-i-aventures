import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';

/**
 * La bombolla ✦ que porta a les idees de la IA (/c/:id/idees, F7). Només la veu el màster; el
 * marc de la campanya (CampaignShell) decideix on surt. És l'únic accés a la pàgina.
 */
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