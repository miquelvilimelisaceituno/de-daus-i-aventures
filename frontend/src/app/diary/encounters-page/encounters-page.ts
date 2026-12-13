import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { EntityService } from '../../compendium/entity.service';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { EncounterCard } from '../encounter-card/encounter-card';
import { EncounterStatus, EncounterType, ENCOUNTER_STATUS_LABELS, ENCOUNTER_TYPE_LABELS, ENCOUNTER_TYPES } from '../encounter.model';
import { EncounterService } from '../encounter.service';
import { SessionService } from '../session.service';

/**
 * Tots els encontres de la campanya amb filtres (/c/:id/encontres, HU-24): tipus, sessió, lloc
 * i participant; el màster, també l'estat. L'API només dona al jugador els jugats i, als
 * selectors, només hi ha les entitats que ja coneix.
 */

@Component({
  imports: [RouterLink, Button, EncounterCard, Loading],
  selector: 'app-encounters-page',
  styleUrl: './encounters-page.scss',
  templateUrl: './encounters-page.html',
})
export class EncountersPage {
    protected readonly context = inject(CampaignContext);

  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;
  protected readonly types = ENCOUNTER_TYPES;
  protected readonly statusLabels = ENCOUNTER_STATUS_LABELS;

  // Filtres. Buit ('' o undefined) vol dir «tots».
  protected readonly type = signal<EncounterType | undefined>(undefined);
  protected readonly sessionId = signal('');
  protected readonly locationId = signal('');
  protected readonly participantId = signal('');
  protected readonly status = signal<EncounterStatus | ''>('');

  private readonly campaignId = () => this.context.campaign()?.id;

  protected readonly encounters = inject(EncounterService).list(this.campaignId, () => ({
    type: this.type(),
    sessionId: this.sessionId(),
    locationId: this.locationId(),
    participantId: this.participantId(),
    status: this.status() || undefined,
  }));

  protected readonly sessions = inject(SessionService).list(this.campaignId);
  private readonly entities = inject(EntityService).list(this.campaignId, () => ({}));
  protected readonly locations = computed(() => this.entities.value().filter((e) => e.type === 'location'));
  protected readonly participants = computed(() => this.entities.value().filter((e) => e.type !== 'location'));

  protected readonly filtered = computed(
    () => !!(this.type() || this.sessionId() || this.locationId() || this.participantId() || this.status()),
  );

  protected clearFilters(): void {
    this.type.set(undefined);
    this.sessionId.set('');
    this.locationId.set('');
    this.participantId.set('');
    this.status.set('');
  }
}
