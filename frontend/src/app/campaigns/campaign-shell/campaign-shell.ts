import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {  NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { LucideCalendarDays, LucideHouse, LucideChartColumn, LucideLibrary, LucideMap, LucideSettings } from '@lucide/angular';
import { IdeasBubble } from '../../ideas/ideas-bubble/ideas-bubble';
import { isIdeasPath } from '../../ideas/ideas-data';
import { CampaignContext } from '../campaign-context.service';

@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideHouse,
    LucideLibrary,
    LucideCalendarDays,
    LucideMap,
    LucideChartColumn,
    LucideSettings,
    IdeasBubble,
  ],
  selector: 'app-campaign-shell',
  styleUrl: './campaign-shell.scss',
  templateUrl: './campaign-shell.html',
})
export class CampaignShell {
  protected readonly context = inject(CampaignContext);
  private readonly router = inject(Router);

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );

  protected readonly diaryActive = computed(() => {
    const [, c, id, section] = this.path().split('/');
    return c === 'c' && (section === undefined || section === 'diari' || section === 'encontres') && !!id;
  });
  protected readonly ideasActive = computed(() => isIdeasPath(this.path()));
}