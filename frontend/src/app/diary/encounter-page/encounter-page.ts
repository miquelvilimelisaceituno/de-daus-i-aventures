import { Component, computed, inject, input, resource } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { EncounterCard } from '../encounter-card/encounter-card';
import { EncounterService } from '../encounter.service';

/**
 * Un encontre (/c/:id/encontres/:encounterId): la seva targeta sola, amb l'enllaç a la sessió i,
 * per al màster, «Edita» (prova final, 14/12). S'hi arriba clicant el títol d'un encontre a la
 * sessió, a /encontres, a les aparicions d'una entitat o al popup del mapa.
 * Un jugador que obre un encontre planificat rep «no trobat», com amb l'API (D3).
 */
@Component({
  imports: [RouterLink, Button, Loading, EncounterCard],
  selector: 'app-encounter-page',
  styleUrl: './encounter-page.scss',
  templateUrl: './encounter-page.html',
})
export class EncounterPage {
  protected readonly context = inject(CampaignContext);
  private readonly encounterService = inject(EncounterService);

  /** :encounterId de la ruta (withComponentInputBinding). */
  readonly encounterId = input.required<string>();

  protected readonly encounter = resource({
    params: () => {
      const campaignId = this.context.campaign()?.id;
      return campaignId ? { campaignId, id: this.encounterId() } : undefined;
    },
    loader: ({ params }) => this.encounterService.get(params.campaignId, params.id),
  });

  protected readonly notFound = computed(() => {
    const error = this.encounter.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  protected readonly canManage = computed(() => this.context.isMaster() && !this.context.isArchived());
}
