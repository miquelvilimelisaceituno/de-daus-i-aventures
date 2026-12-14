import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Card } from '../../shared/ui/card/card';
import { Encounter, ENCOUNTER_STATUS_LABELS, ENCOUNTER_TYPE_LABELS } from '../encounter.model';

@Component({
  imports: [RouterLink, Card],
  selector: 'app-encounter-card',
  styleUrl: './encounter-card.scss',
  templateUrl: './encounter-card.html',
})
export class EncounterCard {
  readonly encounter = input.required<Encounter>();
  readonly showSession = input(false);
  readonly linkTitle = input(true);

  private readonly context = inject(CampaignContext);
  protected readonly campaignPath = computed(() => ['/c', this.context.campaign()?.id ?? '']);

  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;
  protected readonly statusLabels = ENCOUNTER_STATUS_LABELS;
}