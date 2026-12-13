import { Component, inject  } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { formatDateTime } from '../../shared/dates/date-time';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { Card } from '../../shared/ui/card/card';
import { SESSION_STATUS_LABELS } from '../session.model';
import { SessionService } from '../session.service';

/**
 * Crònica de la campanya (/c/:id/diari): les sessions en ordre de número (HU-23).
 * Les cancel·lades també hi surten, marcades. El màster en pot crear de noves (HU-20).
 */

@Component({
  imports: [RouterLink, Button, Card, Loading],
  selector: 'app-diary-page',
  styleUrl: './diary-page.scss',
  templateUrl: './diary-page.html',
})
export class DiaryPage {
  protected readonly context = inject(CampaignContext);
  private readonly sessionService = inject(SessionService);

  protected readonly statusLabels = SESSION_STATUS_LABELS;
  protected readonly formatDateTime = formatDateTime;

  protected readonly sessions = this.sessionService.list(() => this.context.campaign()?.id);
}
