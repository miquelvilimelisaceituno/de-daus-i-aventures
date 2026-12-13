import { TestBed } from '@angular/core/testing';
import { Loading } from './loading';

describe('Loading', () => {
  async function render(text?: string) {
    const fixture = TestBed.createComponent(Loading);
    if (text) fixture.componentRef.setInput('text', text);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('announces «Carregant…» by default in a status region', async () => {
    const element = await render();

    const status = element.querySelector('[role="status"]')!;
    expect(status.textContent?.trim()).toBe('Carregant…');
  });

  it('accepts its own text', async () => {
    const element = await render('Carregant el mapa…');

    expect(element.textContent?.trim()).toBe('Carregant el mapa…');
  });

  it('hides the d20 from screen readers', async () => {
    const element = await render();

    expect(element.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
