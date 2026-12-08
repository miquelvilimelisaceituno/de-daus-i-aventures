import { Component, DOCUMENT, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CalendarOptions, DatesSetInfo, FullCalendarModule } from '@fullcalendar/angular';
import dayGridPlugin from '@fullcalendar/angular/daygrid';
import listPlugin from '@fullcalendar/angular/list';
import classicTheme from '@fullcalendar/angular/themes/classic';
import caLocale from 'fullcalendar/locales/ca';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { SESSION_STATUS_LABELS, SessionStatus } from '../../diary/session.model';
import { SessionService } from '../../diary/session.service';
import { Button } from '../../shared/ui/button/button';
import { filterSessions, sessionToEvent } from '../calendar-events';

const STATUSES: SessionStatus[] = ['scheduled', 'played', 'cancelled'];

/** Per sota d'aquesta amplada, el mes es mostra com una llista: la graella no hi cap. */
const NARROW = '(max-width: 767.98px)';

/**
 * Calendari de la campanya (/c/:id/calendari, F5): les sessions del mes visible (HU-53), filtrades per estat amb caselles.
 * Tota la pàgina es carrega de forma diferida.
 */

@Component({
  imports: [FullCalendarModule, RouterLink, Button],
  selector: 'app-calendar-page',
  styleUrl: './calendar-page.scss',
  templateUrl: './calendar-page.html',
  // Les cel·les del calendari les crea FullCalendar, no la plantilla: amb l'encapsulació per
  // defecte, Angular afegiria [_ngcontent-…] als selectors i els estils no s'hi aplicarien.
  encapsulation: ViewEncapsulation.None,
})
export class CalendarPage {
  protected readonly context = inject(CampaignContext);
  private readonly sessionService = inject(SessionService);

  protected readonly allStatuses = STATUSES;
  protected readonly statusLabels = SESSION_STATUS_LABELS;

  /** El màster d'una campanya que no està arxivada: només ell pot canviar el calendari. */
  protected readonly canEdit = computed(() => this.context.isMaster() && !this.context.isArchived());

  /** Els estats marcats a les caselles: de primer, tots. */
  protected readonly statuses = signal<ReadonlySet<SessionStatus>>(new Set(STATUSES));

  /** L'interval visible, [from, to), que FullCalendar avisa amb datesSet. */
  private readonly range = signal<{ from: string; to: string } | undefined>(undefined);

  /** Les sessions de l'interval visible. Fins que FullCalendar no diu quin és, no es demana res. */
  protected readonly sessions = this.sessionService.list(
    () => (this.range() ? this.context.campaign()?.id : undefined),
    () => this.range() ?? {},
  );

  private readonly narrow = inject(DOCUMENT).defaultView?.matchMedia?.(NARROW).matches ?? false;

  protected readonly options = computed<CalendarOptions>(() => ({
    plugins: [classicTheme, dayGridPlugin, listPlugin],
    initialView: this.narrow ? 'listMonth' : 'dayGridMonth',
    locale: caLocale,
    // Com a la resta de l'app (D53 §7): les dates es mostren en hora de Madrid.
    timeZone: 'Europe/Madrid',
    events: filterSessions(this.sessions.value(), this.statuses()).map((session) =>
      sessionToEvent(session, this.canEdit()),
    ),
    datesSet: (info) => this.setRange(info),
  }));

  protected toggle(status: SessionStatus, checked: boolean) {
    this.statuses.update((current) => {
      const next = new Set(current);
      if (checked) next.add(status);
      else next.delete(status);
      return next;
    });
  }

  /** Només canvia si l'interval és un altre: si no, cada redibuix tornaria a demanar les sessions. */
  private setRange({ start, end }: DatesSetInfo) {
    const from = start.toISOString();
    const to = end.toISOString();
    const current = this.range();
    if (current?.from !== from || current?.to !== to) this.range.set({ from, to });
  }
}
