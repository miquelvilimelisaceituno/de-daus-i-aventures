import { Component, DOCUMENT, ElementRef, ViewEncapsulation, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CalendarOptions, DatesSetInfo, FullCalendarComponent, FullCalendarModule, EventDropInfo, DateClickInfo, EventClickInfo } from '@fullcalendar/angular';
import dayGridPlugin from '@fullcalendar/angular/daygrid';
import interactionPlugin from '@fullcalendar/angular/interaction';
import listPlugin from '@fullcalendar/angular/list';
import classicTheme from '@fullcalendar/angular/themes/classic';
import caLocale from 'fullcalendar/locales/ca';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { SESSION_STATUS_LABELS, SessionStatus, Session } from '../../diary/session.model';
import { SessionService } from '../../diary/session.service';
import { formatDateTime } from '../../shared/dates/date-time';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { filterSessions, sessionToEvent, movedDates } from '../calendar-events';
import { ConfirmService } from '../../shared/ui/confirm-dialog/confirm.service';

const STATUSES: SessionStatus[] = ['scheduled', 'played', 'cancelled'];

const NARROW = '(max-width: 767.98px)';

@Component({
  imports: [FullCalendarModule, RouterLink, Button],
  selector: 'app-calendar-page',
  styleUrl: './calendar-page.scss',
  templateUrl: './calendar-page.html',
  encapsulation: ViewEncapsulation.None,
})
export class CalendarPage {
  private readonly confirmService = inject(ConfirmService);
  protected readonly context = inject(CampaignContext);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly allStatuses = STATUSES;
  protected readonly statusLabels = SESSION_STATUS_LABELS;
  protected readonly formatDateTime = formatDateTime;

  protected readonly canEdit = computed(() => this.context.isMaster() && !this.context.isArchived());

  protected readonly statuses = signal<ReadonlySet<SessionStatus>>(new Set(STATUSES));

  private readonly range = signal<{ from: string; to: string } | undefined>(undefined);

  protected readonly sessions = this.sessionService.list(
    () => (this.range() ? this.context.campaign()?.id : undefined),
    () => this.range() ?? {},
  );

  private readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(
    () => this.sessions.value().find((session) => session.id === this.selectedId()) ?? null,
  );

  protected readonly actionError = signal<string | null>(null);
  protected readonly busy = signal(false);

  private readonly window = inject(DOCUMENT).defaultView;
  private readonly narrow = this.window?.matchMedia?.(NARROW).matches ?? false;

  private readonly calendar = viewChild(FullCalendarComponent);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panell');

  private readonly played = this.sessionService.list(
    () => this.context.campaign()?.id,
    () => ({ status: 'played' }),
  );
  protected readonly lastPlayed = computed(() =>
    this.played
      .value()
      ?.reduce<Session | null>((last, s) => (!last || s.startsAt > last.startsAt ? s : last), null) ?? null,
  );

  protected readonly options = computed<CalendarOptions>(() => ({
    plugins: [classicTheme, dayGridPlugin, listPlugin, interactionPlugin],
    initialView: this.narrow ? 'listMonth' : 'dayGridMonth',
    headerToolbar: { start: 'title', end: 'today prev,next' },
    locale: caLocale,
    timeZone: 'Europe/Madrid',
    eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
    events: filterSessions(this.sessions.value(), this.statuses()).map((session) =>
      sessionToEvent(session, this.canEdit()),
    ),
    datesSet: (info) => this.setRange(info),
    dateClick: this.canEdit() ? (info) => this.createOn(info) : undefined,
    eventDrop: (info) => this.move(info),
    eventClick: (info) => this.select(info),
  }));

  protected toggle(status: SessionStatus, checked: boolean) {
    this.statuses.update((current) => {
      const next = new Set(current);
      if (checked) next.add(status);
      else next.delete(status);
      return next;
    });
  }

  protected goToLastPlayed() {
    const session = this.lastPlayed();
    if (session) this.calendar()?.getApi().gotoDate(session.startsAt);
  }

  protected close() {
    this.selectedId.set(null);
    this.actionError.set(null);
  }

  protected async cancel(session: Session) {
    if (!(await this.confirmService.ask(`Vols cancel·lar la sessió ${session.number}? No s’esborra res i la pots tornar a programar.`, 'Cancel·la la sessió'))) return;
    return this.run('No s’ha pogut cancel·lar. Torna-ho a provar', async (cid) => {
      const cancelled = await this.sessionService.cancel(cid, session.id);
      this.sessions.update((list) => list.map((s) => (s.id === cancelled.id ? cancelled : s)));
    });
  }

  protected async remove(session: Session) {
    if (!(await this.confirmService.ask(`Segur que vols eliminar la sessió ${session.number}? També s’eliminaran els seus encontres planificats.`, 'Elimina'))) return;
    return this.run('No s’ha pogut eliminar. Torna-ho a provar', async (cid) => {
      await this.sessionService.remove(cid, session.id);
      this.sessions.update((list) => list.filter((s) => s.id !== session.id));
      this.selectedId.set(null);
    });
  }

  private async run(fallback: string, action: (campaignId: string) => Promise<void>) {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || this.busy()) return;

    this.busy.set(true);
    this.actionError.set(null);
    try {
      await action(campaignId);
    } catch (error) {
      this.actionError.set(apiErrorMessage(error, fallback));
    } finally {
      this.busy.set(false);
    }
  }

  private select({ event, jsEvent }: EventClickInfo) {
    jsEvent.preventDefault();
    this.actionError.set(null);
    this.selectedId.set(event.id);
    const reduce = this.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    setTimeout(() =>
      this.panel()?.nativeElement.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }),
    );
  }

  private createOn({ dateStr }: DateClickInfo) {
    void this.router.navigate(['../diari/nova'], { relativeTo: this.route, queryParams: { data: dateStr } });
  }

  private async move({ event, revert }: EventDropInfo) {
    const campaignId = this.context.campaign()?.id;
    if (!campaignId || !event.start) return revert();

    this.actionError.set(null);
    try {
      const updated = await this.sessionService.update(campaignId, event.id, movedDates(event.start, event.end));
      this.sessions.update((list) => list.map((s) => (s.id === updated.id ? updated : s)));
    } catch (error) {
      revert();
      this.actionError.set(apiErrorMessage(error, 'No s’ha pogut moure la sessió. Torna-ho a provar'));
    }
  }

  private setRange({ start, end }: DatesSetInfo) {
    const from = start.toISOString();
    const to = end.toISOString();
    const current = this.range();
    if (current?.from !== from || current?.to !== to) this.range.set({ from, to });
  }
}
