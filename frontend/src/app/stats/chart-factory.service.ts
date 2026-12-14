import { Service } from '@angular/core';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { ChartData, chartConfig } from './stats-data';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
);

export interface DrawnChart {
  destroy(): void;
}

@Service()
export class ChartFactory {
  draw(canvas: HTMLCanvasElement, data: ChartData): DrawnChart {
    const styles = getComputedStyle(canvas);
    const token = (name: string) => styles.getPropertyValue(name).trim();
    return new Chart(canvas, chartConfig(data, token, token('--c-text-sec'), token('--f-text')));
  }
}