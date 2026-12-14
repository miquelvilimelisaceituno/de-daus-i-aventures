import { Component, input } from '@angular/core';

@Component({
  imports: [],
  selector: 'button[appButton], a[appButton]',
  styleUrl: './button.scss',
  templateUrl: './button.html',
  host: { '[class.secundari]': "variant() === 'secundari'" },
})
export class Button {
  readonly variant = input<'primari' | 'secundari'>('primari');
}
