import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Encounter } from '../encounter.model';
import { EncounterService } from '../encounter.service';
import { EMBOSCADA } from '../testing/fake-resource';
import { EncounterPage } from './encounter-page';

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('EncounterPage', () => {
  let get: ReturnType<typeof vi.fn>;

  async function render({ encounter = EMBOSCADA as Encounter | HttpErrorResponse, master = true, archived = false } = {}) {
    get = encounter instanceof HttpErrorResponse ? vi.fn().mockRejectedValue(encounter) : vi.fn().mockResolvedValue(encounter);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CampaignContext,
          useValue: { campaign: signal({ id: 'c1' }), isMaster: signal(master), isArchived: signal(archived) },
        },
        { provide: EncounterService, useValue: { get } },
      ],
    });
    const fixture = TestBed.createComponent(EncounterPage);
    fixture.componentRef.setInput('encounterId', 'en1');
    await settle();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('loads the encounter and shows it with a link back to its session', async () => {
    const page = await render();

    expect(get).toHaveBeenCalledWith('c1', 'en1');
    expect(page.querySelector('h1')?.textContent).toBe('Emboscada al pont');
    expect(page.querySelector('.tornar')?.textContent).toContain('Sessió 3 · El pont de Ponent');
    expect(page.querySelector('app-encounter-card h3 a')).toBeNull();
  });

  it('the master can edit it; a player or an archived campaign cannot', async () => {
    expect((await render()).querySelector('a[href$="/editar"]')).not.toBeNull();
    TestBed.resetTestingModule();
    expect((await render({ master: false })).querySelector('a[href$="/editar"]')).toBeNull();
    TestBed.resetTestingModule();
    expect((await render({ archived: true })).querySelector('a[href$="/editar"]')).toBeNull();
  });

  it('an encounter that does not exist (or is hidden from a player) says «not found»', async () => {
    const page = await render({ encounter: new HttpErrorResponse({ status: 404 }) });

    expect(page.querySelector('h1')?.textContent).toBe('No trobat');
    expect(page.textContent).toContain('Aquest encontre no existeix.');
  });

  it('other errors offer to try again', async () => {
    const page = await render({ encounter: new HttpErrorResponse({ status: 500 }) });

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No s’ha pogut carregar l’encontre.');
    expect(page.querySelector('button')?.textContent).toContain('Torna-ho a provar');
  });
});
