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

  protected readonly sessions = inject(SessionService).list(this.campaignId);

  protected readonly fromSession = signal<number | null>(null);
  protected readonly toSession = signal<number | null>(null);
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

  private static number(value: string): number | null {
    return value ? Number(value) : null;
  }

  protected setFrom(value: string) {
    const from = StatsPage.number(value);
    this.fromSession.set(from);
    const to = this.toSession();
    if (from !== null && to !== null && to < from) this.toSession.set(null);
  }

  protected setTo(value: string) {
    this.toSession.set(StatsPage.number(value));
  }
}