export function focusFirstInvalid(root: HTMLElement): void {
  setTimeout(() => {
    const target =
      root.querySelector<HTMLElement>('[formcontrolname].ng-invalid, [formarrayname].ng-invalid') ??
      root.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      root.querySelector<HTMLElement>('.missatge.error, .error');
    if (!target) return;

    const focusable = target.matches('input, select, textarea')
      ? target
      : target.querySelector<HTMLElement>('input, select, textarea, button');
    const reduce = root.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    target.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    focusable?.focus({ preventScroll: true });
  });
}
