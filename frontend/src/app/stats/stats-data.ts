// Dades de les gràfiques d'estadístiques (F8), sense Chart.js ni DOM: funcions pures amb tests.
import type { ChartConfiguration } from 'chart.js';
import { ENCOUNTER_TYPE_LABELS, ENCOUNTER_TYPES, EncounterType } from '../diary/encounter.model';
import { SESSION_STATUS_LABELS, Session, SessionStatus } from '../diary/session.model';
import { Stats } from './stats.model';

/** Les quatre gràfiques de la pàgina (HU-80). */
export type ChartKey = 'sessions' | 'types' | 'perSession' | 'locations';

/** Una gràfica, a punt per dibuixar. Els colors són noms de variables CSS (tokens «grimori»). */
export interface ChartData {
  kind: 'doughnut' | 'bar' | 'horizontalBar';
  labels: string[];
  /** El títol del tooltip de cada barra, si ha de dir més que l'etiqueta (p. ex. el títol de la sessió). */
  tooltips?: string[];
  values: number[];
  colors: string[];
  /** L'alternativa en text per als lectors de pantalla (aria-label del canvas). */
  summary: string;
}

const SESSION_STATUSES: SessionStatus[] = ['scheduled', 'played', 'cancelled'];

/**
 * Colors com al calendari (HU-53): programada en oxblood, jugada en verd i cancel·lada grisa.
 * Jugada no va en tinta: amb la paleta de D64, tinta i oxblood quasi no es distingeixen (1,2:1).
 */
export const SESSION_STATUS_COLORS: Record<SessionStatus, string> = {
  scheduled: '--c-primari',
  played: '--c-exit',
  cancelled: '--c-vora-camp',
};

/** Els colors de cada tipus d'encontre (Guia d'estil). */
export const ENCOUNTER_TYPE_COLORS: Record<EncounterType, string> = {
  combat: '--c-combat',
  social: '--c-social',
  exploration: '--c-exploracio',
  discovery: '--c-descobriment',
};

/** «a», «a i b», «a, b i c». */
export function listInCatalan(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} i ${items.at(-1)}`;
}

/** «Sessions per estat. Programada: 1, Jugada: 9 i Cancel·lada: 0.» Sense dades: «… Cap dada.» */
export function summarize(title: string, labels: string[], values: number[]): string {
  if (labels.length === 0) return `${title}. Cap dada.`;
  return `${title}. ${listInCatalan(labels.map((label, i) => `${label}: ${values[i]}`))}.`;
}

export function sessionsByStatusChart(stats: Stats): ChartData {
  const labels = SESSION_STATUSES.map((status) => SESSION_STATUS_LABELS[status]);
  const values = SESSION_STATUSES.map((status) => stats.sessionsByStatus[status]);
  return {
    kind: 'doughnut',
    labels,
    values,
    colors: SESSION_STATUSES.map((status) => SESSION_STATUS_COLORS[status]),
    summary: summarize('Sessions per estat', labels, values),
  };
}

export function encountersByTypeChart(stats: Stats): ChartData {
  const labels = ENCOUNTER_TYPES.map((type) => ENCOUNTER_TYPE_LABELS[type]);
  const values = ENCOUNTER_TYPES.map((type) => stats.encountersByType[type]);
  return {
    kind: 'bar',
    labels,
    values,
    colors: ENCOUNTER_TYPES.map((type) => ENCOUNTER_TYPE_COLORS[type]),
    summary: summarize('Encontres per tipus', labels, values),
  };
}

/** L'eix porta «S1», «S2»… (hi cap al mòbil); el tooltip i el resum, el número i el títol. */
export function encountersBySessionChart(stats: Stats): ChartData {
  const sessions = stats.encountersBySession;
  const values = sessions.map((s) => s.count);
  return {
    kind: 'bar',
    labels: sessions.map((s) => `S${s.number}`),
    tooltips: sessions.map((s) => `Sessió ${s.number} · ${s.title}`),
    values,
    colors: sessions.map(() => '--c-primari'),
    summary: summarize(
      'Encontres per sessió',
      sessions.map((s) => `Sessió ${s.number}`),
      values,
    ),
  };
}

export function topLocationsChart(stats: Stats): ChartData {
  const labels = stats.topLocations.map((l) => l.name);
  const values = stats.topLocations.map((l) => l.count);
  return {
    kind: 'horizontalBar',
    labels,
    values,
    colors: labels.map(() => '--c-or-text'), // --c-or fa 1,75:1 sobre el fons (D64)
    summary: summarize('Llocs més visitats', labels, values),
  };
}

/** Les quatre gràfiques alhora: l'interval les canvia totes (HU-81). */
export function statsCharts(stats: Stats): Record<ChartKey, ChartData> {
  return {
    sessions: sessionsByStatusChart(stats),
    types: encountersByTypeChart(stats),
    perSession: encountersBySessionChart(stats),
    locations: topLocationsChart(stats),
  };
}

/** Les sessions que pot oferir «A la sessió»: les iguals o posteriors a «De la sessió». */
export function sessionsFrom(sessions: Session[], fromSession: number | null): Session[] {
  return fromSession === null ? sessions : sessions.filter((s) => s.number >= fromSession);
}

/**
 * La configuració de Chart.js d'una gràfica. `color` tradueix un token («--c-combat») al color real;
 * `text` és el color del text dels eixos i la llegenda. Els recomptes són enters: eixos sense decimals.
 */
export function chartConfig(
  data: ChartData,
  color: (token: string) => string,
  text: string,
  font: string,
): ChartConfiguration<'doughnut' | 'bar'> {
  const dataset = { data: data.values, backgroundColor: data.colors.map(color), borderWidth: 0 };
  // L'alçada la posa el contenidor (.llenc), no la proporció del canvas.
  const base = { responsive: true, maintainAspectRatio: false };
  if (data.kind === 'doughnut') {
    return {
      type: 'doughnut',
      data: { labels: data.labels, datasets: [dataset] },
      options: {
        ...base,
        plugins: {
          legend: { position: 'bottom', labels: { color: text, font: { family: font } } },
        },
      },
    };
  }
  const horizontal = data.kind === 'horizontalBar';
  const integers = {
    beginAtZero: true,
    ticks: { precision: 0, color: text, font: { family: font } },
  };
  const labels = { ticks: { color: text, font: { family: font } } };
  return {
    type: 'bar',
    data: { labels: data.labels, datasets: [dataset] },
    options: {
      ...base,
      indexAxis: horizontal ? 'y' : 'x',
      scales: horizontal ? { x: integers, y: labels } : { x: labels, y: integers },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => data.tooltips?.[items[0]?.dataIndex] ?? items[0]?.label ?? '',
          },
        },
      },
    },
  };
}