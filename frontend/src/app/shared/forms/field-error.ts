import { AbstractControl } from '@angular/forms';

export function fieldError(
  control: AbstractControl,
  submitted: boolean,
  messages: Record<string, string>,
): string | null {
  if (control.valid || !(control.touched || submitted)) return null;
  const key = Object.keys(messages).find((error) => control.hasError(error));
  return key ? messages[key] : null;
}