import { TestBed } from '@angular/core/testing';
import { Chart } from 'chart.js';
import { ChartFactory } from './chart-factory.service';
import { ChartData } from './stats-data';

const DATA: ChartData = {
  kind: 'bar',
  labels: ['Combat', 'Social'],
  values: [2, 1],
  colors: ['--c-combat', '--c-social'],
  summary: 'Encontres per tipus. Combat: 2 i Social: 1.',
};

describe('ChartFactory', () => {
  it('creates a Chart.js chart on the canvas, with the colours of the CSS tokens', () => {
    // jsdom no dibuixa en un canvas: Chart.js ho avisa per la consola, però la gràfica es crea igual.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const canvas = document.createElement('canvas');
    canvas.style.setProperty('--c-combat', ' #8e2a1f');
    canvas.style.setProperty('--c-social', '#2f5d7c');
    document.body.append(canvas);

    const chart = TestBed.inject(ChartFactory).draw(canvas, DATA) as Chart;

    expect(chart).toBeInstanceOf(Chart);
    expect((chart.config as { type: string }).type).toBe('bar');
    expect(chart.config.data.datasets[0].backgroundColor).toEqual(['#8e2a1f', '#2f5d7c']);
    chart.destroy();
    canvas.remove();
  });
});