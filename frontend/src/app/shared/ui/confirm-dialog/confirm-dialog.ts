import { Component, ElementRef, OnDestroy, inject, signal, viewChild } from '@angular/core';
import { Button } from '../button/button';
import { ConfirmHost, ConfirmService } from './confirm.service';

/**
 * El diàleg de confirmació de l'app: un <dialog> modal amb la pregunta i dos botons.
 * Escape o «Cancel·la» responen que no. Només n'hi ha un, a l'App (app.html).
 */
@Component({
  imports: [Button],
  selector: 'app-confirm-dialog',
  styleUrl: './confirm-dialog.scss',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog implements ConfirmHost, OnDestroy {
  private readonly service = inject(ConfirmService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialeg');

  protected readonly message = signal('');
  protected readonly confirmLabel = signal('D’acord');
  private resolve: ((answer: boolean) => void) | null = null;

  constructor() {
    this.service.register(this);
  }

  ngOnDestroy(): void {
    this.service.unregister(this);
    this.answer(false);
  }

  open(message: string, confirmLabel: string): Promise<boolean> {
    // Si ja n'hi havia una d'oberta, aquella respon que no.
    this.answer(false);
    this.message.set(message);
    this.confirmLabel.set(confirmLabel);
    const dialog = this.dialog().nativeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return new Promise((resolve) => (this.resolve = resolve));
  }

  protected answer(value: boolean): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    const resolve = this.resolve;
    this.resolve = null;
    resolve?.(value);
  }
}
