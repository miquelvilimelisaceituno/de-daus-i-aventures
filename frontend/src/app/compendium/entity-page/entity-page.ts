import { Component, computed, inject, input, resource, signal  } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { apiErrorMessage } from '../../shared/http/api-error';
import { EncounterCard } from '../../diary/encounter-card/encounter-card';
import { EncounterService } from '../../diary/encounter.service';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { Entity, ENTITY_TYPE_LABELS } from '../entity.model';
import { EntityService } from '../entity.service';
import { ConfirmService } from '../../shared/ui/confirm-dialog/confirm.service';

@Component({
  imports: [RouterLink, Button, EncounterCard, Loading],
  selector: 'app-entity-page',
  styleUrl: './entity-page.scss',
  templateUrl: './entity-page.html',
})
export class EntityPage {
  private readonly confirmService = inject(ConfirmService);
  protected readonly context = inject(CampaignContext);
  private readonly entityService = inject(EntityService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly entityId = input.required<string>();

  protected readonly typeLabels = ENTITY_TYPE_LABELS;

  protected readonly entity = resource({
    params: () => {
      const campaignId = this.context.campaign()?.id;
      return campaignId ? { campaignId, id: this.entityId() } : undefined;
    },
    loader: ({ params }) => this.entityService.get(params.campaignId, params.id),
  });

  protected readonly appearances = inject(EncounterService).appearances(
    () => this.context.campaign()?.id,
    () => this.entityId(),
  );

  protected readonly notFound = computed(() => {
    const error = this.entity.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  protected readonly canManage = computed(() => this.context.isMaster() && !this.context.isArchived());

  protected readonly busy = signal(false);
  protected readonly actionError = signal<string | null>(null);

  protected reveal(entity: Entity) {
    return this.run((cid) => this.entityService.reveal(cid, entity.id));
  }

  protected async hide(entity: Entity) {
    if (!(await this.confirmService.ask(`«${entity.name}» deixarà de ser visible per als jugadors. Vols amagar-la?`, 'Amaga-la'))) return;
    return this.run((cid) => this.entityService.update(cid, entity.id, { isSecret: true }));
  }

  protected archive(entity: Entity) {
    return this.run((cid) => this.entityService.archive(cid, entity.id));
  }

  protected unarchive(entity: Entity) {
    return this.run((cid) => this.entityService.unarchive(cid, entity.id));
  }

  protected async remove(entity: Entity): Promise<void> {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || this.busy()) return;
    if (!(await this.confirmService.ask(`Segur que vols eliminar «${entity.name}»? No es pot desfer.`, 'Elimina-la'))) return;

    this.busy.set(true);
    this.actionError.set(null);
    try {
      await this.entityService.remove(campaignId, entity.id);
      await this.router.navigate(['..'], { relativeTo: this.route });
    } catch (error) {
      this.actionError.set(apiErrorMessage(error, 'No s’ha pogut eliminar. Torna-ho a provar'));
    } finally {
      this.busy.set(false);
    }
  }

  private async run(action: (campaignId: string) => Promise<Entity>): Promise<void> {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || this.busy()) return;

    this.busy.set(true);
    this.actionError.set(null);
    try {
      this.entity.set(await action(campaignId));
    } catch (error) {
      this.actionError.set(apiErrorMessage(error, 'No s’ha pogut desar el canvi. Torna-ho a provar'));
    } finally {
      this.busy.set(false);
    }
  }
}
