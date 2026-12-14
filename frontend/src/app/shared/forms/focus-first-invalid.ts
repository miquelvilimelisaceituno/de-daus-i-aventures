/**
 * Quan s'envia un formulari amb errors, porta la vista i el focus al primer camp que cal omplir
 * o corregir (prova final, 14/12). En un formulari llarg, el missatge d'error podia quedar fora
 * de pantalla i semblava que el botó no feia res.
 *
 * Es crida després de marcar el formulari com a enviat: espera que Angular pinti els errors
 * i busca, per ordre, el primer control no vàlid, un camp marcat amb aria-invalid o el
 * primer missatge d'error del formulari (com «L'hora de fi ha de ser posterior a la d'inici»,
 * que és un error de tot el grup).
 */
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
    // Al centre de la pantalla: que no quedi sota la capçalera fixa de l'escriptori.
    target.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    focusable?.focus({ preventScroll: true });
  });
}
