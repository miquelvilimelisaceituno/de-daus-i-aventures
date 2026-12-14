import { HttpErrorResponse } from '@angular/common/http';
import { computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CampaignDetail, Member } from '../campaign.model';
import { CampaignContext } from '../campaign-context.service';
import { CampaignService } from '../campaign.service';
import { CampaignConfig } from './campaign-config';

const CAMPAIGN: CampaignDetail = {
  id: 'c1',
  name: 'El final infinit',
  description: null,
  imageUrl: null,
  archivedAt: null,
  role: 'master',
  inviteCode: 'DRAC2024',
  inviteOpen: false,
  maxPlayers: 4,
};
const MEMBERS: Member[] = [
  { userId: 'u1', name: 'Miquel', avatarUrl: null, role: 'master', joinedAt: '2026-11-01' },
  { userId: 'u2', name: 'Laia', avatarUrl: null, role: 'player', joinedAt: '2026-11-02' },
  { userId: 'u3', name: 'Pau', avatarUrl: null, role: 'player', joinedAt: '2026-11-03' },
];

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('CampaignConfig', () => {
  let fixture: ComponentFixture<CampaignConfig>;
  let page: HTMLElement;
  let campaign: ReturnType<typeof signal<CampaignDetail | null>>;
  let service: {
    members: () => unknown;
    regenerateInviteCode: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    removeMember: ReturnType<typeof vi.fn>;
    archive: ReturnType<typeof vi.fn>;
    unarchive: ReturnType<typeof vi.fn>;
  };
  let reload: ReturnType<typeof vi.fn>;
  let confirmSpy: ReturnType<typeof vi.spyOn>;

  async function render(initial: CampaignDetail = CAMPAIGN) {
    campaign = signal<CampaignDetail | null>(initial);
    reload = vi.fn();
    service = {
      members: () => ({ value: signal(MEMBERS), error: signal(undefined), reload }),
      regenerateInviteCode: vi.fn().mockResolvedValue('NOU12345'),
      update: vi.fn(async (_id: string, changes: Partial<CampaignDetail>) => ({ ...campaign()!, ...changes })),
      removeMember: vi.fn().mockResolvedValue(undefined),
      archive: vi.fn(async () => ({ ...campaign()!, archivedAt: '2026-12-14T16:00:00.000Z' })),
      unarchive: vi.fn(async () => ({ ...campaign()!, archivedAt: null })),
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CampaignContext,
          useValue: {
            campaign,
            isArchived: computed(() => campaign()?.archivedAt != null),
            patch: (changes: Partial<CampaignDetail>) => campaign.update((c) => ({ ...c!, ...changes })),
          },
        },
        { provide: CampaignService, useValue: service },
      ],
    });
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    fixture = TestBed.createComponent(CampaignConfig);
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function stable() {
    await settle();
    await fixture.whenStable();
  }

  function button(text: string): HTMLButtonElement | undefined {
    return [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
  }

  const maxInput = () => page.querySelector<HTMLInputElement>('input[type="number"]')!;
  const openCheckbox = () => page.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  const alerts = () => [...page.querySelectorAll('[role="alert"]')].map((a) => a.textContent?.trim());
  const statuses = () => [...page.querySelectorAll('[role="status"]')].map((a) => a.textContent?.trim());

  async function setMax(value: string) {
    maxInput().value = value;
    maxInput().dispatchEvent(new Event('input'));
    await stable();
  }

  describe('invite code', () => {
    it('shows the current code', async () => {
      await render();

      expect(page.querySelector('.codi')?.textContent).toBe('DRAC2024');
    });

    it('copies the code to the clipboard', async () => {
      await render();
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

      button('Copia el codi')!.click();
      await stable();

      expect(writeText).toHaveBeenCalledWith('DRAC2024');
      expect(statuses()).toContain('Codi copiat');
    });

    it('explains how to copy by hand when the clipboard is not available', async () => {
      await render();
      const writeText = vi.fn().mockRejectedValue(new Error('denied'));
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

      button('Copia el codi')!.click();
      await stable();

      expect(alerts()[0]).toContain('copia’l a mà');
    });

    it('regenerates the code after confirming and shows the new one', async () => {
      await render();

      button('Genera’n un de nou')!.click();
      await stable();

      expect(confirmSpy).toHaveBeenCalled();
      expect(service.regenerateInviteCode).toHaveBeenCalledWith('c1');
      expect(page.querySelector('.codi')?.textContent).toBe('NOU12345');
    });

    it('asks the API only once when regenerate is clicked twice', async () => {
      await render();
      let finish!: (code: string) => void;
      service.regenerateInviteCode.mockReturnValue(new Promise<string>((resolve) => (finish = resolve)));

      button('Genera’n un de nou')!.click();
      await stable();
      expect(button('Generant…')!.disabled).toBe(true);
      button('Generant…')!.click();
      finish('NOU12345');
      await stable();

      expect(service.regenerateInviteCode).toHaveBeenCalledTimes(1);
    });
  });

  describe('invitations', () => {
    it('fills the form with the current settings', async () => {
      await render();

      expect(openCheckbox().checked).toBe(false);
      expect(maxInput().value).toBe('4');
      expect(page.textContent).toContain('Ara hi ha 2 jugadors');
    });

    it('saves the «invitations open» checkbox as soon as it changes', async () => {
      await render();
      openCheckbox().click();
      await stable();

      expect(service.update).toHaveBeenCalledWith('c1', { inviteOpen: true, maxPlayers: 4 });
      expect(campaign()?.inviteOpen).toBe(true);
      expect(statuses()).toContain('Canvis desats');
    });

    it('saves the maximum with the button and updates the campaign', async () => {
      await render();
      await setMax('3');

      page.querySelector('form')!.dispatchEvent(new Event('submit'));
      await stable();

      expect(service.update).toHaveBeenCalledWith('c1', { inviteOpen: false, maxPlayers: 3 });
      expect(campaign()?.maxPlayers).toBe(3);
      expect(statuses()).toContain('Canvis desats');
    });

    it('does not save a maximum outside 1–12', async () => {
      await render();
      await setMax('13');

      page.querySelector('form')!.dispatchEvent(new Event('submit'));
      await stable();

      expect(service.update).not.toHaveBeenCalled();
      expect(page.textContent).toContain('entre 1 i 12');
    });

    it('warns when the maximum is below the current players', async () => {
      await render();
      await setMax('1');

      expect(statuses().some((s) => s?.includes('no s’expulsa ningú'))).toBe(true);
    });

    it('shows the API message when saving fails, and keeps the changes', async () => {
      await render();
      service.update.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 409, error: { error: 'La campanya està arxivada' } }),
      );
      await setMax('5');

      page.querySelector('form')!.dispatchEvent(new Event('submit'));
      await stable();

      expect(alerts()).toContain('La campanya està arxivada');
      expect(maxInput().value).toBe('5');
    });
  });

  describe('campaign image (D64)', () => {
    const IMAGE = 'https://exemple.cat/campanya.png';
    const imageInput = () => page.querySelector<HTMLInputElement>('input[formcontrolname="imageUrl"]')!;
    const imageForm = () => page.querySelector<HTMLFormElement>('form[aria-labelledby="titol-imatge"]')!;
    const preview = () => page.querySelector<HTMLImageElement>('img.previsualitzacio');

    async function setImage(value: string) {
      imageInput().value = value;
      imageInput().dispatchEvent(new Event('input'));
      await stable();
    }

    it('fills the field and shows the current image, or leaves both empty', async () => {
      await render({ ...CAMPAIGN, imageUrl: IMAGE });
      expect(imageInput().value).toBe(IMAGE);
      expect(preview()?.getAttribute('src')).toBe(IMAGE);

      TestBed.resetTestingModule();
      await render();
      expect(imageInput().value).toBe('');
      expect(preview()).toBeNull();
      expect(button('Treu la imatge')).toBeUndefined();
    });

    it('saves only the campaign image and updates the campaign', async () => {
      await render();
      await setImage(`  ${IMAGE}  `);

      imageForm().dispatchEvent(new Event('submit'));
      await stable();

      expect(service.update).toHaveBeenCalledWith('c1', { imageUrl: IMAGE });
      expect(campaign()?.imageUrl).toBe(IMAGE);
      expect(statuses()).toContain('Imatge desada');
      expect(preview()?.getAttribute('src')).toBe(IMAGE);
    });

    it.each(['campanya/logo.png', 'ftp://exemple.cat/logo.png'])('does not save %s', async (value) => {
      await render();
      await setImage(value);

      imageForm().dispatchEvent(new Event('submit'));
      await stable();

      expect(service.update).not.toHaveBeenCalled();
      expect(page.textContent).toContain('Ha de ser una adreça completa');
    });

    it('removes the image without asking', async () => {
      await render({ ...CAMPAIGN, imageUrl: IMAGE });

      button('Treu la imatge')!.click();
      await stable();

      expect(confirmSpy).not.toHaveBeenCalled();
      expect(service.update).toHaveBeenCalledWith('c1', { imageUrl: null });
      expect(campaign()?.imageUrl).toBeNull();
      expect(imageInput().value).toBe('');
    });

    it('shows the API message when saving fails', async () => {
      await render();
      service.update.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 400, error: { error: 'Dades no vàlides' } }),
      );
      await setImage(IMAGE);

      imageForm().dispatchEvent(new Event('submit'));
      await stable();

      expect(alerts()).toContain('Dades no vàlides');
    });

    it('is read-only in an archived campaign', async () => {
      await render({ ...CAMPAIGN, imageUrl: IMAGE, archivedAt: '2026-12-01T00:00:00.000Z' });

      expect(imageInput().disabled).toBe(true);
      expect(button('Desa la imatge')).toBeUndefined();
    });
  });

  describe('map image (HU-61)', () => {
    const MAP = 'https://exemple.cat/mapa.jpg';
    const mapInput = () => page.querySelector<HTMLInputElement>('input[formcontrolname="mapImageUrl"]')!;
    const mapForm = () => page.querySelector<HTMLFormElement>('form[aria-labelledby="titol-mapa"]')!;

    async function setMap(value: string) {
      mapInput().value = value;
      mapInput().dispatchEvent(new Event('input'));
      await stable();
    }

    it('fills the field with the current image, or leaves it empty', async () => {
      await render({ ...CAMPAIGN, mapImageUrl: MAP });
      expect(mapInput().value).toBe(MAP);

      TestBed.resetTestingModule();
      await render();
      expect(mapInput().value).toBe('');
      expect(button('Treu el mapa')).toBeUndefined();
    });

    it('saves only the map image and updates the campaign', async () => {
      await render();
      await setMap(`  ${MAP}  `);

      mapForm().dispatchEvent(new Event('submit'));
      await stable();

      expect(service.update).toHaveBeenCalledWith('c1', { mapImageUrl: MAP });
      expect(campaign()?.mapImageUrl).toBe(MAP);
      expect(statuses()).toContain('Mapa desat');
      expect(button('Treu el mapa')).toBeDefined();
    });

    it('an empty field removes the map (null)', async () => {
      await render({ ...CAMPAIGN, mapImageUrl: MAP });
      await setMap('');

      mapForm().dispatchEvent(new Event('submit'));
      await stable();

      expect(service.update).toHaveBeenCalledWith('c1', { mapImageUrl: null });
    });

    it.each(['campanya/mapa.jpg', 'ftp://exemple.cat/mapa.jpg', `https://exemple.cat/${'a'.repeat(500)}.jpg`])(
      'does not save %s',
      async (value) => {
        await render();
        await setMap(value);

        mapForm().dispatchEvent(new Event('submit'));
        await stable();

        expect(service.update).not.toHaveBeenCalled();
        expect(page.textContent).toContain('Ha de ser una adreça completa');
      },
    );

    it('removes the map after confirming', async () => {
      await render({ ...CAMPAIGN, mapImageUrl: MAP });

      button('Treu el mapa')!.click();
      await stable();

      expect(confirmSpy).toHaveBeenCalled();
      expect(service.update).toHaveBeenCalledWith('c1', { mapImageUrl: null });
      expect(campaign()?.mapImageUrl).toBeNull();
      expect(mapInput().value).toBe('');
    });

    it('does not remove the map when the master cancels', async () => {
      await render({ ...CAMPAIGN, mapImageUrl: MAP });
      confirmSpy.mockReturnValue(false);

      button('Treu el mapa')!.click();
      await stable();

      expect(service.update).not.toHaveBeenCalled();
    });

    it('shows the API message when saving fails', async () => {
      await render();
      service.update.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 400, error: { error: 'Dades no vàlides' } }),
      );
      await setMap(MAP);

      mapForm().dispatchEvent(new Event('submit'));
      await stable();

      expect(alerts()).toContain('Dades no vàlides');
      expect(mapInput().value).toBe(MAP);
    });
  });

  describe('members', () => {
    it('expels a player after confirming and reloads the list', async () => {
      await render();

      page.querySelector<HTMLButtonElement>('button[aria-label="Expulsa Laia"]')!.click();
      await stable();

      expect(service.removeMember).toHaveBeenCalledWith('c1', 'u2');
      expect(reload).toHaveBeenCalled();
    });

    it('does nothing when the master cancels', async () => {
      await render();
      confirmSpy.mockReturnValue(false);

      page.querySelector<HTMLButtonElement>('button[aria-label="Expulsa Laia"]')!.click();
      await stable();

      expect(service.removeMember).not.toHaveBeenCalled();
    });

    it('explains and refreshes the list when the player had already left (404)', async () => {
      await render();
      service.removeMember.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 404, error: { error: 'Membre no trobat' } }),
      );

      page.querySelector<HTMLButtonElement>('button[aria-label="Expulsa Laia"]')!.click();
      await stable();

      expect(alerts()).toContain('Laia ja no forma part de la campanya.');
      expect(reload).toHaveBeenCalled();
    });
  });

  describe('archived campaign', () => {
    it('is read-only: no actions and a disabled form', async () => {
      await render({ ...CAMPAIGN, archivedAt: '2026-11-01T10:00:00.000Z' });

      expect(page.querySelector('[role="note"]')?.textContent).toContain('arxivada');
      expect(button('Genera’n un de nou')).toBeUndefined();
      expect(button('Desa aquest màxim de jugadors')).toBeUndefined();
      expect(page.querySelector('button[aria-label^="Expulsa"]')).toBeNull();
      expect(maxInput().disabled).toBe(true);
      expect(page.querySelector<HTMLInputElement>('input[type="url"]')!.disabled).toBe(true);
      expect(button('Desa el mapa')).toBeUndefined();
    });
  });

  describe('archive (HU-17)', () => {
    it('archives the campaign after confirming: the forms become read-only', async () => {
      await render();

      button('Arxiva la campanya')!.click();
      await stable();

      expect(confirmSpy).toHaveBeenCalled();
      expect(service.archive).toHaveBeenCalledWith('c1');
      expect(campaign()?.archivedAt).not.toBeNull();
      expect(maxInput().disabled).toBe(true);
      expect(button('Desarxiva la campanya')).toBeDefined();
    });

    it('does nothing when the master cancels', async () => {
      await render();
      confirmSpy.mockReturnValue(false);

      button('Arxiva la campanya')!.click();
      await stable();

      expect(service.archive).not.toHaveBeenCalled();
    });

    it('unarchives without asking, and the forms can be edited again', async () => {
      await render({ ...CAMPAIGN, archivedAt: '2026-11-01T10:00:00.000Z' });

      button('Desarxiva la campanya')!.click();
      await stable();

      expect(confirmSpy).not.toHaveBeenCalled();
      expect(service.unarchive).toHaveBeenCalledWith('c1');
      expect(campaign()?.archivedAt).toBeNull();
      expect(maxInput().disabled).toBe(false);
      expect(service.update).not.toHaveBeenCalled();
    });

    it('shows the API message when it fails', async () => {
      await render();
      service.archive.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 409, error: { error: 'La campanya està arxivada i és només de lectura' } }),
      );

      button('Arxiva la campanya')!.click();
      await stable();

      expect(alerts()).toContain('La campanya està arxivada i és només de lectura');
    });
  });
});
