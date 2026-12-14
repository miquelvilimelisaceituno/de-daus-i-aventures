import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Card } from '../../shared/ui/card/card';
import { Encounter, ENCOUNTER_STATUS_LABELS, ENCOUNTER_TYPE_LABELS } from '../encounter.model';

/**
 Un encontre en una targeta: tipus, estat, lloc, participants i descripció. Es fa servir a la fitxa de la sessió, a /encontres i a les aparicions d'una entitat. Els enllaços són absoluts perquè la targeta viu a pàgines de profunditats diferents.
 Les accions del màster (si n'hi ha) entren pel contingut: <app-encounter-card>…botons…</…>.
 */
@Component({
  imports: [RouterLink, Card],
  selector: 'app-encounter-card',
  styleUrl: './encounter-card.scss',
  templateUrl: './encounter-card.html',
})
export class EncounterCard {
  readonly encounter = input.required<Encounter>();
  /** Fora de la fitxa de la sessió, diu de quina sessió és (amb l'enllaç). */
  readonly showSession = input(false);
  /** El títol enllaça a la pàgina de l'encontre, menys a la mateixa pàgina (prova final, 14/12). */
  readonly linkTitle = input(true);

  private readonly context = inject(CampaignContext);
  protected readonly campaignPath = computed(() => ['/c', this.context.campaign()?.id ?? '']);

  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;
  protected readonly statusLabels = ENCOUNTER_STATUS_LABELS;
}