import { Component, inject, signal, computed } from '@angular/core';
import { Router, RouterLink} from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { ROLE_LABELS } from '../campaign.model';
import { CampaignContext } from '../campaign-context.service';
import { CampaignService } from '../campaign.service';
import { MemberList } from '../member-list/member-list';
import { Session } from '../../diary/session.model';
import { SessionService } from '../../diary/session.service';
import { formatDateTime } from '../../shared/dates/date-time';
import { ConfirmService } from '../../shared/ui/confirm-dialog/confirm.service';

/**
 * Inici de la campanya (/c/:id) = diari (Sitemap): la propera sessió, l'última jugada amb l'enllaç a tota la crònica, i el grup.
 */
@Component({
  imports: [RouterLink, Button, MemberList, Loading],
  selector: 'app-campaign-home',
  styleUrl: './campaign-home.scss',
  templateUrl: './campaign-home.html',
})
export class CampaignHome {
  private readonly confirmService = inject(ConfirmService);
  protected readonly context = inject(CampaignContext);
  private readonly campaignService = inject(CampaignService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly roleLabels = ROLE_LABELS;
  protected readonly members = this.campaignService.members(() => this.context.campaign()?.id);

  private readonly sessionService = inject(SessionService);
  protected readonly sessions = this.sessionService.list(() => this.context.campaign()?.id);
  protected readonly formatDateTime = formatDateTime;

    /** La programada que comença abans (encara que ja hagi passat l'hora: el màster no l'ha marcada). */
  protected readonly nextSession = computed(() =>
    this.sessions
      .value()
      .filter((s) => s.status === 'scheduled')
      .reduce<Session | undefined>((first, s) => (!first || s.startsAt < first.startsAt ? s : first), undefined),
  );

  /** La jugada amb el número més alt: les sessions arriben en ordre de número. */
  protected readonly lastPlayed = computed(() =>
    this.sessions
      .value()
      .filter((s) => s.status === 'played')
      .at(-1),
  );

  protected readonly leaving = signal(false);
  protected readonly leaveError = signal<string | null>(null);

  /** Sortir de la campanya (HU-15). Només els jugadors: el màster no pot sortir (MVP §5.2). */
  protected async leave(): Promise<void> {
    const campaign = this.context.campaign();
    const me = this.auth.profile();
    if (!campaign || !me || this.leaving()) return;
    if (!(await this.confirmService.ask(`Segur que vols sortir de «${campaign.name}»? Hi podràs tornar amb un codi vàlid.`, 'Surt de la campanya'))) return;

    this.leaving.set(true);
    this.leaveError.set(null);
    try {
      await this.campaignService.removeMember(campaign.id, me.id);
      await this.router.navigateByUrl('/campanyes');
      this.context.clear();
    } catch (error) {
      this.leaveError.set(apiErrorMessage(error, 'No s’ha pogut sortir de la campanya. Torna-ho a provar'));
    } finally {
      this.leaving.set(false);
    }
  }
}