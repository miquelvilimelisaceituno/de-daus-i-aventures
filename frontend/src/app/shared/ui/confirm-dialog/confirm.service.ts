import { Service } from '@angular/core';

export interface ConfirmHost {
  open(message: string, confirmLabel: string): Promise<boolean>;
}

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
