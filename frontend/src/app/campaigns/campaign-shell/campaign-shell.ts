import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {  NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { LucideBookOpen, LucideCalendarDays, LucideChartColumn, LucideLibrary, LucideMap, LucideSettings } from '@lucide/angular';
import { IdeasBubble } from '../../ideas/ideas-bubble/ideas-bubble';
import { isIdeasPath } from '../../ideas/ideas-data';
import { CampaignContext } from '../campaign-context.service';

/**
 * Marc de /c/:id: la navegació de la campanya i, a dins, la pàgina de cada secció.
 * Mòbil: barra inferior fixa (D43). A partir de 1200 px: menú lateral (Sitemap §1), que també porta «Estadístiques» (F8): a la barra del mòbil no hi cap.
 * Per al màster, la bombolla ✦ de les idees de la IA (F7) a totes les pàgines menys la d'idees.
 */
@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideBookOpen,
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

  /** L'adreça actual, sense ?query ni #fragment. */
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );

  /**
   * «Diari» queda marcat a l'inici de la campanya i a tot el que hi penja: la crònica
   * (/diari/...) i els encontres (/encontres/...). routerLinkActive només en sap marcar un.
   */
  protected readonly diaryActive = computed(() => {
    const [, c, id, section] = this.path().split('/');
    return c === 'c' && (section === undefined || section === 'diari' || section === 'encontres') && !!id;
  });
  /** A la pàgina d'idees no cal la bombolla. */
  protected readonly ideasActive = computed(() => isIdeasPath(this.path()));
}