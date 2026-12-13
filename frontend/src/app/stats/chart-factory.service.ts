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

// Només les peces que fan servir les gràfiques: la resta de Chart.js no entra al chunk.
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

/** Una gràfica dibuixada: la pàgina la destrueix abans de dibuixar-ne una de nova al mateix lloc. */
export interface DrawnChart {
  destroy(): void;
}

/**
 * Dibuixa les gràfiques amb Chart.js (F8). És l'únic fitxer que l'importa: com que només el fa servir
 * la pàgina d'estadístiques, Chart.js es carrega de forma diferida amb ella. Als tests se substitueix
 * per un doble (jsdom no té canvas).
 */
@Service()
export class ChartFactory {
  draw(canvas: HTMLCanvasElement, data: ChartData): DrawnChart {
    // Els colors i la lletra surten dels tokens CSS, com a la resta de l'app.
    const styles = getComputedStyle(canvas);
    const token = (name: string) => styles.getPropertyValue(name).trim();
    return new Chart(canvas, chartConfig(data, token, token('--c-text-sec'), token('--f-text')));
  }
}