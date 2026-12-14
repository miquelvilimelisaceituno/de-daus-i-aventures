import { TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';
import { ConfirmService } from './confirm.service';

describe('ConfirmService and ConfirmDialog', () => {
  afterEach(() => vi.restoreAllMocks());

  it('without a dialog on the page, falls back to the browser confirm()', async () => {
    const service = TestBed.inject(ConfirmService);
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    await expect(service.ask('Segur?')).resolves.toBe(true);
    expect(confirmSpy).toHaveBeenCalledWith('Segur?');
  });

  async function render() {
    const fixture = TestBed.createComponent(ConfirmDialog);
    await fixture.whenStable();
    const service = TestBed.inject(ConfirmService);
    const page = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...page.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === text)!;
    return { fixture, service, page, button };
  }

  it('shows the question with the app style and answers yes with the confirm button', async () => {
    const { fixture, service, page, button } = await render();
    const confirmSpy = vi.spyOn(window, 'confirm');

    const answer = service.ask('Segur que vols eliminar «Yrrosa»?', 'Elimina-la');
    await fixture.whenStable();

    expect(page.querySelector('dialog')!.open).toBe(true);
    expect(page.querySelector('.pregunta')?.textContent).toBe('Segur que vols eliminar «Yrrosa»?');
    button('Elimina-la').click();
    await expect(answer).resolves.toBe(true);
    expect(page.querySelector('dialog')!.open).toBe(false);
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('«Cancel·la» and Escape answer no', async () => {
    const { fixture, service, page, button } = await render();

    const first = service.ask('Segur?');
    await fixture.whenStable();
    button('Cancel·la').click();
    await expect(first).resolves.toBe(false);

    const second = service.ask('Segur?');
    await fixture.whenStable();
    page.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await expect(second).resolves.toBe(false);
  });

  it('a new question answers no to the one that was still open, and closing the app does too', async () => {
    const { fixture, service } = await render();

    const first = service.ask('Primera?');
    const second = service.ask('Segona?');
    await expect(first).resolves.toBe(false);

    fixture.destroy();
    await expect(second).resolves.toBe(false);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await expect(service.ask('Sense diàleg?')).resolves.toBe(true);
  });
});
