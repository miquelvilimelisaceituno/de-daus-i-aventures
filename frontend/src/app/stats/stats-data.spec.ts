import type { Session } from '../diary/session.model';
import {
  ChartData,
  chartConfig,
  encountersBySessionChart,
  encountersByTypeChart,
  listInCatalan,
  sessionsByStatusChart,
  sessionsFrom,
  statsCharts,
  summarize,
  topLocationsChart,
} from './stats-data';
import { Stats } from './stats.model';

const STATS: Stats = {
  sessionsByStatus: { scheduled: 1, played: 9, cancelled: 0 },
  encountersByType: { combat: 10, social: 8, exploration: 6, discovery: 4 },
  encountersBySession: [
    { number: 1, title: 'La taverna del Corb', count: 3 },
    { number: 2, title: 'El pont de boira', count: 0 },
  ],
  topLocations: [
    { id: 'l1', name: 'Yrrossa', count: 7 },
    { id: 'l2', name: 'El pont de Ponent', count: 4 },
  ],
};

const session = (number: number): Session => ({
  id: `s${number}`,
  number,
  title: `Sessió ${number}`,
  summary: null,
  startsAt: '2026-11-28T17:00:00.000Z',
  endsAt: null,
  status: 'played',
});

describe('stats-data', () => {
  describe('listInCatalan and summarize', () => {
    it('joins the items with commas and «i» before the last one', () => {
      expect(listInCatalan([])).toBe('');
      expect(listInCatalan(['a'])).toBe('a');
      expect(listInCatalan(['a', 'b'])).toBe('a i b');
      expect(listInCatalan(['a', 'b', 'c'])).toBe('a, b i c');
    });

    it('writes the text alternative of a chart, also when it has no data', () => {
      expect(summarize('Encontres per tipus', ['Combat', 'Social'], [2, 0])).toBe(
        'Encontres per tipus. Combat: 2 i Social: 0.',
      );
      expect(summarize('Llocs més visitats', [], [])).toBe('Llocs més visitats. Cap dada.');
    });
  });

  it('sessions by status: the three states in order, with the colours of the calendar', () => {
    expect(sessionsByStatusChart(STATS)).toEqual({
      kind: 'doughnut',
      labels: ['Programada', 'Jugada', 'Cancel·lada'],
      values: [1, 9, 0],
      colors: ['--c-primari', '--c-exit', '--c-vora-camp'],
      summary: 'Sessions per estat. Programada: 1, Jugada: 9 i Cancel·lada: 0.',
    });
  });

  it('encounters by type: the four types, with their colours', () => {
    const chart = encountersByTypeChart(STATS);

    expect(chart.kind).toBe('bar');
    expect(chart.labels).toEqual(['Combat', 'Social', 'Exploració', 'Descobriment']);
    expect(chart.values).toEqual([10, 8, 6, 4]);
    expect(chart.colors).toEqual([
      '--c-combat',
      '--c-social',
      '--c-exploracio',
      '--c-descobriment',
    ]);
  });

  it('encounters by session: short labels on the axis, the title in the tooltip and the summary', () => {
    const chart = encountersBySessionChart(STATS);

    expect(chart.labels).toEqual(['S1', 'S2']);
    expect(chart.tooltips).toEqual([
      'Sessió 1 · La taverna del Corb',
      'Sessió 2 · El pont de boira',
    ]);
    expect(chart.values).toEqual([3, 0]);
    expect(chart.summary).toBe('Encontres per sessió. Sessió 1: 3 i Sessió 2: 0.');
  });

  it('most visited locations: horizontal bars, in the order of the API', () => {
    const chart = topLocationsChart(STATS);

    expect(chart.kind).toBe('horizontalBar');
    expect(chart.labels).toEqual(['Yrrossa', 'El pont de Ponent']);
    expect(chart.values).toEqual([7, 4]);
    expect(chart.colors).toEqual(['--c-or-text', '--c-or-text']); // --c-or no arriba a 3:1 (D64)
    expect(chart.summary).toBe('Llocs més visitats. Yrrossa: 7 i El pont de Ponent: 4.');
  });

  it('builds the four charts at once (HU-81)', () => {
    expect(Object.keys(statsCharts(STATS))).toEqual([
      'sessions',
      'types',
      'perSession',
      'locations',
    ]);
  });

  describe('sessionsFrom', () => {
    const sessions = [session(1), session(2), session(3)];

    it('offers every session when there is no start', () => {
      expect(sessionsFrom(sessions, null)).toEqual(sessions);
    });

    it('offers the start session and the later ones', () => {
      expect(sessionsFrom(sessions, 2).map((s) => s.number)).toEqual([2, 3]);
    });
  });

  describe('chartConfig', () => {
    const color = (token: string) => `color(${token})`;
    const config = (data: ChartData) => chartConfig(data, color, '#6b5a47', 'Lora');

    it('a doughnut with the resolved colours and the legend below', () => {
      const result = config(sessionsByStatusChart(STATS));

      expect(result.type).toBe('doughnut');
      expect(result.data.labels).toEqual(['Programada', 'Jugada', 'Cancel·lada']);
      expect(result.data.datasets[0].backgroundColor).toEqual([
        'color(--c-primari)',
        'color(--c-exit)',
        'color(--c-vora-camp)',
      ]);
      expect(result.options?.plugins?.legend).toMatchObject({ position: 'bottom' });
    });

    it('vertical bars without legend and with whole numbers on the y axis', () => {
      const result = config(encountersByTypeChart(STATS));
      const options = result.options as {
        indexAxis: string;
        scales: Record<string, { ticks?: object }>;
      };

      expect(result.type).toBe('bar');
      expect(options.indexAxis).toBe('x');
      expect(options.scales['y'].ticks).toMatchObject({ precision: 0 });
      expect(result.options?.plugins?.legend).toEqual({ display: false });
    });

    it('horizontal bars put the whole numbers on the x axis', () => {
      const result = config(topLocationsChart(STATS));
      const options = result.options as {
        indexAxis: string;
        scales: Record<string, { ticks?: object }>;
      };

      expect(options.indexAxis).toBe('y');
      expect(options.scales['x'].ticks).toMatchObject({ precision: 0 });
    });

    it('the tooltip shows the title of the session, or the label when there is none', () => {
      const title = (data: ChartData, dataIndex: number) => {
        const callbacks = chartConfig(data, color, '', '').options?.plugins?.tooltip?.callbacks as {
          title: (items: { dataIndex: number; label: string }[]) => string;
        };
        return callbacks.title([{ dataIndex, label: data.labels[dataIndex] }]);
      };

      expect(title(encountersBySessionChart(STATS), 1)).toBe('Sessió 2 · El pont de boira');
      expect(title(encountersByTypeChart(STATS), 0)).toBe('Combat');
    });
  });
});