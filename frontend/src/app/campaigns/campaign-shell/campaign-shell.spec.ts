import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CampaignContext } from '../campaign-context.service';
import { CampaignShell } from './campaign-shell';

@Component({ selector: 'app-test-section', template: '<p>Section</p>' })
class TestSection {}

describe('CampaignShell', () => {
  const isMaster = signal(false);

  async function render(url = '/c/c1') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'c/:id',
            component: CampaignShell,
            children: [
              { path: '', component: TestSection },
              { path: 'diari/:sessionId', component: TestSection },
              { path: 'encontres', component: TestSection },
              { path: 'compendi', component: TestSection },
              { path: 'idees', component: TestSection },
            ],
          },
        ]),
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1', name: 'El final infinit' }), isMaster } },
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    return { harness, page: harness.fixture.nativeElement as HTMLElement };
  }

  const labels = (page: HTMLElement) => [...page.querySelectorAll('nav a')].map((a) => a.textContent?.trim());

  it('shows the campaign sections, with links inside the campaign', async () => {
    isMaster.set(false);
    const { page } = await render();

    expect(labels(page)).toEqual(['Diari', 'Compendi', 'Calendari', 'Mapa', 'Estadístiques']);
    expect(page.querySelector('a[href="/c/c1/compendi"]')).not.toBeNull();
  });

  it('puts «Estadístiques» only in the side menu: on mobile the bar has no room (F8)', async () => {
    isMaster.set(false);
    const { page } = await render();

    const stats = page.querySelector('a[href="/c/c1/estadistiques"]');
    expect(stats?.closest('li')?.classList).toContain('nomes-escriptori');
    expect(page.querySelectorAll('li.nomes-escriptori').length).toBe(1);
  });

  it('adds the settings link only for the master', async () => {
    isMaster.set(true);
    const { page } = await render();

    expect(labels(page)).toContain('Configuració');
    expect(page.querySelector('a[href="/c/c1/config"]')).not.toBeNull();
  });

  it('marks the current section as active', async () => {
    isMaster.set(false);
    const { page } = await render();

    const diary = page.querySelector('nav a')!;
    expect(diary.classList).toContain('actiu');
    expect(diary.getAttribute('aria-current')).toBe('page');
  });

  it('keeps «Diari» active inside the chronicle and the encounters, and not in the other sections', async () => {
    isMaster.set(false);
    const { harness, page } = await render('/c/c1/diari/s3');
    const diary = () => page.querySelector('nav a')!;
    expect(diary().classList).toContain('actiu');

    await harness.navigateByUrl('/c/c1/encontres?type=combat');
    harness.detectChanges();
    expect(diary().classList).toContain('actiu');
    expect(diary().getAttribute('aria-current')).toBe('page');

    await harness.navigateByUrl('/c/c1/compendi');
    harness.detectChanges();
    expect(diary().classList).not.toContain('actiu');
    expect(diary().getAttribute('aria-current')).toBeNull();
    expect(page.querySelector('a[href="/c/c1/compendi"]')?.classList).toContain('actiu');
  });

  it('shows the ideas bubble ✦ only to the master, and not on the ideas page (F7)', async () => {
    isMaster.set(false);
    const { page: player } = await render();
    expect(player.querySelector('app-ideas-bubble')).toBeNull();

    TestBed.resetTestingModule();
    isMaster.set(true);
    const { harness, page } = await render('/c/c1/compendi');
    expect(page.querySelector('app-ideas-bubble a')?.getAttribute('href')).toBe('/c/c1/idees');

    await harness.navigateByUrl('/c/c1/idees');
    harness.detectChanges();
    expect(page.querySelector('app-ideas-bubble')).toBeNull();
  });
});
