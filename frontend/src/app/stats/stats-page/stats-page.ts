import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { SessionService } from '../../diary/session.service';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { ChartFactory, DrawnChart } from '../chart-factory.service';
import { ChartData, ChartKey, sessionsFrom, statsCharts } from '../stats-data';
import { StatsService } from '../stats.service';

/**
 * Estadístiques de la campanya (/c/:id/estadistiques, F8): quatre gràfiques amb els recomptes de
 * l'API (HU-80) i l'interval de sessions que les canvia totes alhora (HU-81). Tota la pàgina, i
 * Chart.js amb ella, es carrega de forma diferida (com Leaflet al mapa).
 */
@Component({
  imports: [Button, Loading],
  selector: 'app-stats-page',
  styleUrl: './stats-page.scss',
  templateUrl: './stats-page.html',
})
export class StatsPage {
  private readonly context = inject(CampaignContext);
  private readonly factory = inject(ChartFactory);

  private readonly campaignId = () => this.context.campaign()?.id;

  /** Totes les sessions, per als desplegables (i per saber si encara no n'hi ha cap). */
  protected readonly sessions = inject(SessionService).list(this.campaignId);

  /** L'interval (HU-81): null vol dir «sense límit». */
  protected readonly fromSession = signal<number | null>(null);
  protected readonly toSession = signal<number | null>(null);
  /** «A la sessió» només ofereix les sessions iguals o posteriors a «De la sessió». */
  protected readonly endOptions = computed(() =>
    sessionsFrom(this.sessions.value(), this.fromSession()),
  );

  protected readonly stats = inject(StatsService).get(this.campaignId, () => ({
    fromSession: this.fromSession() ?? undefined,
    toSession: this.toSession() ?? undefined,
  }));
  protected readonly charts = computed(() => {
    const stats = this.stats.hasValue() ? this.stats.value() : undefined;
    return stats ? statsCharts(stats) : null;
  });

  // Les consultes de la vista han de ser camps de la classe (Angular les analitza en compilar).
  private readonly sessionsCanvas = viewChild<ElementRef<HTMLCanvasElement>>('sessions');
  private readonly typesCanvas = viewChild<ElementRef<HTMLCanvasElement>>('types');
  private readonly perSessionCanvas = viewChild<ElementRef<HTMLCanvasElement>>('perSession');
  private readonly locationsCanvas = viewChild<ElementRef<HTMLCanvasElement>>('locations');
  private readonly canvases: Record<ChartKey, () => ElementRef<HTMLCanvasElement> | undefined> = {
    sessions: this.sessionsCanvas,
    types: this.typesCanvas,
    perSession: this.perSessionCanvas,
    locations: this.locationsCanvas,
  };
  private readonly drawn = new Map<ChartKey, DrawnChart>();

  constructor() {
    // Després de pintar, cada gràfica es torna a dibuixar quan canvien les dades (o el seu canvas).
    afterRenderEffect(() => {
      const charts = this.charts();
      for (const key of Object.keys(this.canvases) as ChartKey[]) {
        this.draw(key, this.canvases[key]()?.nativeElement, charts?.[key]);
      }
    });
    inject(DestroyRef).onDestroy(() => this.drawn.forEach((chart) => chart.destroy()));
  }

  private draw(key: ChartKey, canvas: HTMLCanvasElement | undefined, data: ChartData | undefined) {
    this.drawn.get(key)?.destroy();
    this.drawn.delete(key);
    if (canvas && data) this.drawn.set(key, this.factory.draw(canvas, data));
  }

  /** Un desplegable: "" vol dir «sense límit». */
  private static number(value: string): number | null {
    return value ? Number(value) : null;
  }

  protected setFrom(value: string) {
    const from = StatsPage.number(value);
    this.fromSession.set(from);
    // Si el final queda abans de l'inici, torna a «fins a l'última».
    const to = this.toSession();
    if (from !== null && to !== null && to < from) this.toSession.set(null);
  }

  protected setTo(value: string) {
    this.toSession.set(StatsPage.number(value));
  }
}