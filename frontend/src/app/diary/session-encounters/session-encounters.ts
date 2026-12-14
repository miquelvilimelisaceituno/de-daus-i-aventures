import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { EncounterCard } from '../encounter-card/encounter-card';
import { Encounter } from '../encounter.model';
import { EncounterService } from '../encounter.service';
import { ConfirmService } from '../../shared/ui/confirm-dialog/confirm.service';

/**
 * Els encontres d'una sessió, dins de la seva fitxa (HU-21, HU-22). El jugador només rep els
 * jugats (ho filtra l'API). El màster en pot afegir, marcar-los com a jugats o planificats,
 * canviar-ne l'ordre (↑↓), editar-los i eliminar-los.
 */

@Component({
  imports: [RouterLink, Button, EncounterCard, Loading],
  selector: 'app-session-encounters',
  styleUrl: './session-encounters.scss',
  templateUrl: './session-encounters.html',
})
export class SessionEncounters {
  private readonly confirmService = inject(ConfirmService);
  readonly sessionId = input.required<string>();
  /** Màster i campanya no arxivada. */
  readonly canManage = input(false);
  /** A una sessió cancel·lada no s'hi afegeixen encontres (només se'n poden treure). */
  readonly cancelled = input(false);

  private readonly context = inject(CampaignContext);
  private readonly encounterService = inject(EncounterService);

  protected readonly encounters = this.encounterService.list(
    () => this.context.campaign()?.id,
    () => ({ sessionId: this.sessionId() }),
  );

  protected readonly campaignPath = computed(() => ['/c', this.context.campaign()?.id ?? '']);
  protected readonly busy = signal(false);
  protected readonly actionError = signal<string | null>(null);

  protected toggleStatus(encounter: Encounter) {
    const status = encounter.status === 'planned' ? 'played' : 'planned';
    return this.run(async (cid) => {
      const updated = await this.encounterService.update(cid, encounter.id, { status });
      this.encounters.update((list) => list.map((e) => (e.id === updated.id ? updated : e)));
    });
  }

  /** Puja (-1) o baixa (+1) un encontre: l'API desa l'ordre sencer i el retorna. */
  protected move(index: number, delta: -1 | 1) {
    const ids = this.encounters.value().map((e) => e.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    return this.run(async (cid) => {
      this.encounters.set(await this.encounterService.reorder(cid, this.sessionId(), ids));
    });
  }

  protected async remove(encounter: Encounter) {
    if (!(await this.confirmService.ask(`Segur que vols eliminar l’encontre «${encounter.title}»?`, 'Elimina'))) return;
    return this.run(async (cid) => {
      await this.encounterService.remove(cid, encounter.id);
      this.encounters.update((list) => list.filter((e) => e.id !== encounter.id));
    });
  }

  private async run(action: (campaignId: string) => Promise<void>): Promise<void> {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || this.busy()) return;

    this.busy.set(true);
    this.actionError.set(null);
    try {
      await action(campaignId);
    } catch (error) {
      this.actionError.set(apiErrorMessage(error, 'No s’ha pogut desar el canvi. Torna-ho a provar'));
    } finally {
      this.busy.set(false);
    }
  }
}
