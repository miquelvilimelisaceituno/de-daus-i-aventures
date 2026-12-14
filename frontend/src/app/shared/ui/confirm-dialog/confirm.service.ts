import { Service } from '@angular/core';

/** Qui sap mostrar la pregunta: el diàleg de l'App (ConfirmDialog). */
export interface ConfirmHost {
  open(message: string, confirmLabel: string): Promise<boolean>;
}

/**
 * Confirmacions amb l'estil de l'app en lloc del confirm() del navegador (prova final, 14/12;
 * substitueix el «confirm() natiu de moment» de D48). Les pàgines fan
 * `if (!(await this.confirmService.ask('…'))) return;`.
 *
 * El diàleg viu a l'App i s'hi registra en crear-se. Si no n'hi ha cap (als tests d'una pàgina
 * sola), es fa servir el confirm() del navegador: així els tests poden continuar decidint la
 * resposta amb vi.spyOn(window, 'confirm').
 */
@Service()
export class ConfirmService {
  private host: ConfirmHost | null = null;

  register(host: ConfirmHost): void {
    this.host = host;
  }

  unregister(host: ConfirmHost): void {
    if (this.host === host) this.host = null;
  }

  ask(message: string, confirmLabel = 'D’acord'): Promise<boolean> {
    return this.host ? this.host.open(message, confirmLabel) : Promise.resolve(window.confirm(message));
  }
}
