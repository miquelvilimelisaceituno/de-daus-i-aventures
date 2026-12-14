import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideSparkles } from '@lucide/angular';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { ENCOUNTER_TYPE_LABELS } from '../../diary/encounter.model';
import { SessionService } from '../../diary/session.service';
import { formatDateTime } from '../../shared/dates/date-time';
import { Button } from '../../shared/ui/button/button';
import {
  FOCUS_MAX,
  IDEA_TYPE_COLORS,
  SLOW_AFTER_MS,
  ideasErrorMessage,
  nextScheduledSession,
} from '../ideas-data';
import { IdeasService } from '../ideas.service';

@Component({
  imports: [RouterLink, Button, LucideSparkles],
  selector: 'app-ideas-page',
  styleUrl: './ideas-page.scss',
  templateUrl: './ideas-page.html',
})
export class IdeasPage {
  private readonly context = inject(CampaignContext);
  private readonly ideasService = inject(IdeasService);
  private readonly campaignId = () => this.context.campaign()?.id;

  protected readonly sessions = inject(SessionService).list(this.campaignId);
  protected readonly nextSession = computed(() => nextScheduledSession(this.sessions.value()));

  protected readonly focus = signal('');
  protected readonly ideas = computed(() => this.ideasService.last(this.campaignId()));
  protected readonly working = signal(false);
  protected readonly slow = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly campaignPath = computed(() => ['/c', this.campaignId() ?? '']);
  protected readonly focusMax = FOCUS_MAX;
  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;
  protected readonly typeColors = IDEA_TYPE_COLORS;
  protected readonly formatDateTime = formatDateTime;

  private slowTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.slowTimer));
  }

  protected setFocus(value: string) {
    this.focus.set(value);
  }

  protected async ask() {
    const id = this.campaignId();
    if (!id || this.working()) return;
    this.working.set(true);
    this.error.set(null);
    this.slowTimer = setTimeout(() => this.slow.set(true), SLOW_AFTER_MS);
    try {
      await this.ideasService.generate(id, this.focus());
    } catch (err) {
      this.error.set(ideasErrorMessage(err));
    } finally {
      clearTimeout(this.slowTimer);
      this.working.set(false);
      this.slow.set(false);
    }
  }
}