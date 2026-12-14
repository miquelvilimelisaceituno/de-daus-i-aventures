import { Component, computed, inject, input, resource, signal  } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { formatDateTime, formatTime } from '../../shared/dates/date-time';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { Session, SESSION_STATUS_LABELS } from '../session.model';
import { SessionService } from '../session.service';
import { SessionEncounters } from '../session-encounters/session-encounters';
import { ConfirmService } from '../../shared/ui/confirm-dialog/confirm.service';

/**
 * Una sessió (/c/:id/diari/:sessionId). El màster la pot editar, marcar com a jugada o tornar-la
 * a programar, cancel·lar-la (HU-25) i eliminar-la si no té encontres jugats.
 * A sota, els encontres de la sessió (SessionEncounters).
 */

@Component({
  imports: [RouterLink, Button, SessionEncounters, Loading],
  selector: 'app-session-page',
  styleUrl: './session-page.scss',
  templateUrl: './session-page.html',
})
export class SessionPage {
  private readonly confirmService = inject(ConfirmService);
  protected readonly context = inject(CampaignContext);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** :sessionId de la ruta (withComponentInputBinding). */
  readonly sessionId = input.required<string>();

  protected readonly statusLabels = SESSION_STATUS_LABELS;
  protected readonly formatDateTime = formatDateTime;
  protected readonly formatTime = formatTime;

  protected readonly session = resource({
    params: () => {
      const campaignId = this.context.campaign()?.id;
      return campaignId ? { campaignId, id: this.sessionId() } : undefined;
    },
    loader: ({ params }) => this.sessionService.get(params.campaignId, params.id),
  });

  protected readonly notFound = computed(() => {
    const error = this.session.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  /** El màster pot fer canvis, si la campanya no està arxivada (només lectura). */
  protected readonly canManage = computed(() => this.context.isMaster() && !this.context.isArchived());

  protected readonly busy = signal(false);
  protected readonly actionError = signal<string | null>(null);

  protected markPlayed(session: Session) {
    return this.run((cid) => this.sessionService.update(cid, session.id, { status: 'played' }));
  }

  /** Torna a programada una sessió jugada (per corregir un error) o cancel·lada. */
  protected reschedule(session: Session) {
    return this.run((cid) => this.sessionService.update(cid, session.id, { status: 'scheduled' }));
  }

  protected async cancel(session: Session) {
    if (!(await this.confirmService.ask(`Vols cancel·lar la sessió ${session.number}? No s’esborra res i la pots tornar a programar.`, 'Cancel·la la sessió'))) return;
    return this.run((cid) => this.sessionService.cancel(cid, session.id));
  }

  protected async remove(session: Session): Promise<void> {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || this.busy()) return;
    if (!(await this.confirmService.ask(`Segur que vols eliminar la sessió ${session.number}? També s’eliminaran els seus encontres planificats.`, 'Elimina'))) return;

    this.busy.set(true);
    this.actionError.set(null);
    try {
      await this.sessionService.remove(campaignId, session.id);
      await this.router.navigate(['..'], { relativeTo: this.route });
    } catch (error) {
      this.actionError.set(apiErrorMessage(error, 'No s’ha pogut eliminar. Torna-ho a provar'));
    } finally {
      this.busy.set(false);
    }
  }

  /** Executa una acció del màster i mostra la sessió tal com l'ha deixat l'API. */
  private async run(action: (campaignId: string) => Promise<Session>): Promise<void> {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || this.busy()) return;

    this.busy.set(true);
    this.actionError.set(null);
    try {
      this.session.set(await action(campaignId));
    } catch (error) {
      this.actionError.set(apiErrorMessage(error, 'No s’ha pogut desar el canvi. Torna-ho a provar'));
    } finally {
      this.busy.set(false);
    }
  }
}
