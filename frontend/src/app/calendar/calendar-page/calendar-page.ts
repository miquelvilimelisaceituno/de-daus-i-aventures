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

/** Per sota d'aquesta amplada, el mes es mostra com una llista: la graella no hi cap. */
const NARROW = '(max-width: 767.98px)';

/**
 * Calendari de la campanya (/c/:id/calendari, F5): les sessions del mes visible (HU-53), filtrades per estat amb caselles.
 * Tota la pàgina es carrega de forma diferida.
 * El màster crea una sessió clicant un dia i en mou una arrossegant-la; clicant-ne una, la pot obrir, editar, cancel·lar o eliminar (HU-54, D55)
 */

@Component({
  imports: [FullCalendarModule, RouterLink, Button],
  selector: 'app-calendar-page',
  styleUrl: './calendar-page.scss',
  templateUrl: './calendar-page.html',
  // Les cel·les del calendari les crea FullCalendar, no la plantilla: amb l'encapsulació per defecte, Angular afegiria [_ngcontent-…] als selectors i els estils no s'hi aplicarien.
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

  /** La sessió clicada: la del panell. Es busca a la llista perquè sempre sigui la versió actual. */
  private readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(
    () => this.sessions.value().find((session) => session.id === this.selectedId()) ?? null,
  );

  /** L'error de l'última acció del màster (moure), amb el missatge de l'API. */
  protected readonly actionError = signal<string | null>(null);
  protected readonly busy = signal(false);

  private readonly window = inject(DOCUMENT).defaultView;
  private readonly narrow = this.window?.matchMedia?.(NARROW).matches ?? false;

  private readonly calendar = viewChild(FullCalendarComponent);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panell');

  /**
   * Les sessions jugades, per poder anar a l'última: les d'«El final infinit» són del 2024 i el
   * calendari s'obre al mes actual (prova final, 14/12).
   */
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
    // A la v7 no hi ha barra per defecte: sense aquesta línia no es podria canviar de mes.
    headerToolbar: { start: 'title', end: 'today prev,next' },
    locale: caLocale,
    // Com a la resta de l'app (D53 §7): les dates es mostren en hora de Madrid.
    timeZone: 'Europe/Madrid',
    // «18:00» en lloc de «18h» (prova final, 14/12).
    eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
    events: filterSessions(this.sessions.value(), this.statuses()).map((session) =>
      sessionToEvent(session, this.canEdit()),
    ),
    datesSet: (info) => this.setRange(info),
    // Sense aquestes dues opcions, clicar un dia no fa res (jugadors i campanyes arxivades).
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

  /** Porta el calendari al mes de l'última sessió jugada. */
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

  /** Una acció del panell: una sola alhora, i l'error de l'API (com el 409 d'eliminar) a la vista. */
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

  /** Clicar una sessió obre el panell amb les seves accions. */
  private select({ event, jsEvent }: EventClickInfo) {
    jsEvent.preventDefault();
    this.actionError.set(null);
    this.selectedId.set(event.id);
    // El panell surt a sobre del calendari: s'hi porta la vista perquè no quedi fora de pantalla.
    const reduce = this.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    setTimeout(() =>
      this.panel()?.nativeElement.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }),
    );
  }

    /** Clicar un dia obre el formulari de sessió nova amb aquell dia (HU-54). */
  private createOn({ dateStr }: DateClickInfo) {
    void this.router.navigate(['../diari/nova'], { relativeTo: this.route, queryParams: { data: dateStr } });
  }

    /**
   * Arrossegar una sessió en canvia la data i manté l'hora (HU-54). Si l'API no ho accepta,
   * la sessió torna on era i es mostra el missatge.
   */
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

  /** Només canvia si l'interval és un altre: si no, cada redibuix tornaria a demanar les sessions. */
  private setRange({ start, end }: DatesSetInfo) {
    const from = start.toISOString();
    const to = end.toISOString();
    const current = this.range();
    if (current?.from !== from || current?.to !== to) this.range.set({ from, to });
  }
}
