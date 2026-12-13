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

/**
 * Idees per a la propera sessió (/c/:id/idees, F7, només el màster): un text opcional i 3 llavors
 * de Claude (HU-70). Mentre espera no es pot tornar a demanar, i als 15 s avisa que pot trigar
 * (HU-72). Les idees es queden mentre l'app està oberta.
 */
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

  /** Una sola petició alhora: el botó està desactivat mentre espera. */
  protected async ask() {
    const id = this.campaignId();
    if (!id || this.working()) return;
    this.working.set(true);
    this.error.set(null);
    this.slowTimer = setTimeout(() => this.slow.set(true), SLOW_AFTER_MS);
    try {
      await this.ideasService.generate(id, this.focus());
    } catch (err) {
      // Les idees d'abans (si n'hi havia) es queden.
      this.error.set(ideasErrorMessage(err));
    } finally {
      clearTimeout(this.slowTimer);
      this.working.set(false);
      this.slow.set(false);
    }
  }
}