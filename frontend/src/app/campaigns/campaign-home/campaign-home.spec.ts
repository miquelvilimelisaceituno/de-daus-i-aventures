import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { Session } from '../../diary/session.model';
import { SessionService } from '../../diary/session.service';
import { CampaignDetail, Member } from '../campaign.model';
import { CampaignContext } from '../campaign-context.service';
import { CampaignService } from '../campaign.service';
import { CampaignHome } from './campaign-home';

const CAMPAIGN: CampaignDetail = {
  id: 'c1',
  name: 'El final infinit',
  description: 'La campanya del grup',
  imageUrl: null,
  archivedAt: null,
  role: 'player',
};
const MEMBERS: Member[] = [
  { userId: 'u1', name: 'Miquel', avatarUrl: null, role: 'master', joinedAt: '2026-11-01' },
  { userId: 'u2', name: 'Laia', avatarUrl: null, role: 'player', joinedAt: '2026-11-02' },
];

const session = (number: number, status: Session['status'], startsAt: string): Session => ({
  id: `s${number}`,
  number,
  title: `Sessió ${number}`,
  summary: null,
  startsAt,
  endsAt: null,
  status,
});
// En ordre de número, com les retorna l'API.
const SESSIONS: Session[] = [
  session(1, 'played', '2026-11-07T17:00:00.000Z'),
  session(2, 'played', '2026-11-14T17:00:00.000Z'),
  session(3, 'cancelled', '2026-11-21T17:00:00.000Z'),
  session(4, 'scheduled', '2026-12-12T17:00:00.000Z'),
  // Corregida a mà: la 5 es juga abans que la 4.
  session(5, 'scheduled', '2026-12-05T17:00:00.000Z'),
];

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('CampaignHome', () => {
  let removeMember: ReturnType<typeof vi.fn>;
  let clear: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.spyOn>;
  let confirmSpy: ReturnType<typeof vi.spyOn>;
  let reloadSessions: ReturnType<typeof vi.fn>;

  async function render(
    campaign: CampaignDetail = CAMPAIGN,
    { sessions = SESSIONS, sessionsError = undefined as unknown, sessionsLoading = false } = {},
  ) {
    reloadSessions = vi.fn();
    removeMember = vi.fn().mockResolvedValue(undefined);
    clear = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CampaignContext,
          useValue: { campaign: signal(campaign), isArchived: signal(campaign.archivedAt !== null), clear },
        },
        {
          provide: CampaignService,
          useValue: {
            members: () => ({ value: signal(MEMBERS), error: signal(undefined), reload: vi.fn() }),
            removeMember,
          },
        },
        { provide: AuthService, useValue: { profile: signal({ id: 'u2', name: 'Laia' }) } },
        {
          provide: SessionService,
          useValue: {
            list: () => ({
              value: signal(sessions),
              isLoading: signal(sessionsLoading),
              error: signal(sessionsError),
              reload: reloadSessions,
            }),
          },
        },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(CampaignHome);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const leaveButton = (page: HTMLElement) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Surt') || b.textContent?.includes('Sortint'));

  it('shows the campaign name, my role and the description', async () => {
    const { page } = await render();

    expect(page.querySelector('h1')?.textContent).toContain('El final infinit');
    expect(page.querySelector('.etiqueta')?.textContent).toBe('Jugador');
    expect(page.textContent).toContain('La campanya del grup');
    expect(page.querySelector('.avis')).toBeNull();
  });

  it('shows the campaign image next to the name, only when there is one (D64)', async () => {
    const { page } = await render({ ...CAMPAIGN, imageUrl: 'https://exemple.cat/logo.png' });

    const image = page.querySelector('.presentacio img')!;
    expect(image.getAttribute('src')).toBe('https://exemple.cat/logo.png');
    expect(image.getAttribute('alt')).toBe('');

    TestBed.resetTestingModule();
    const { page: withoutImage } = await render();
    expect(withoutImage.querySelector('.presentacio img')).toBeNull();
  });

  it('warns that an archived campaign is read-only', async () => {
    const { page } = await render({ ...CAMPAIGN, archivedAt: '2026-11-01T10:00:00.000Z' });

    expect(page.querySelector('.arxivada')).not.toBeNull();
    expect(page.querySelector('[role="note"]')?.textContent).toContain('només es pot consultar');
  });

  describe('diary', () => {
    const entry = (page: HTMLElement, i: number) => page.querySelectorAll('.sessions dd')[i];

    it('shows the scheduled session that starts first as the next one', async () => {
      const { page } = await render();

      expect(entry(page, 0).querySelector('a')?.textContent).toBe('Sessió 5 · Sessió 5');
      expect(entry(page, 0).querySelector('a')?.getAttribute('href')).toBe('/diari/s5');
      expect(entry(page, 0).querySelector('time')?.textContent).toBe('dissabte, 5 de desembre del 2026, a les 18:00');
    });

    it('shows the played session with the highest number as the last one', async () => {
      const { page } = await render();

      expect(entry(page, 1).querySelector('a')?.textContent).toBe('Sessió 2 · Sessió 2');
    });

    it('says so when there is no scheduled or played session', async () => {
      const { page } = await render(CAMPAIGN, { sessions: [session(1, 'cancelled', '2026-11-07T17:00:00.000Z')] });

      expect(entry(page, 0).textContent).toContain('Encara no hi ha cap sessió programada.');
      expect(entry(page, 1).textContent).toContain('Encara no s’ha jugat cap sessió.');
    });

    it('links to the whole chronicle', async () => {
      const { page } = await render();

      expect(page.querySelector('.cronica')?.getAttribute('href')).toBe('/diari');
    });

    it('links to the statistics, also on mobile (F8)', async () => {
      const { page } = await render();

      const links = [...page.querySelectorAll('.enllacos a')].map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
      expect(links).toEqual([
        ['Tota la crònica →', '/diari'],
        ['Estadístiques →', '/estadistiques'],
      ]);
    });

    it('shows a loading message', async () => {
      const { page } = await render(CAMPAIGN, { sessionsLoading: true });

      expect(page.querySelector('.diari')?.textContent).toContain('Carregant…');
    });

    it('shows the error and lets the user try again', async () => {
      const { page } = await render(CAMPAIGN, { sessionsError: new Error('offline') });

      expect(page.querySelector('.diari [role="alert"]')?.textContent).toContain('No s’ha pogut carregar el diari');
      page.querySelector<HTMLButtonElement>('.diari button')!.click();
      expect(reloadSessions).toHaveBeenCalled();
    });
  });

  it('shows the members of the group', async () => {
    const { page } = await render();

    const names = [...page.querySelectorAll('app-member-list .nom')].map((n) => n.textContent);
    expect(names).toEqual(['Miquel', 'Laia']);
  });

  it('does not offer the master a way to leave', async () => {
    const { page } = await render({ ...CAMPAIGN, role: 'master' });

    expect(leaveButton(page)).toBeUndefined();
  });

  it('lets a player leave after confirming, and goes back to my campaigns', async () => {
    const { page } = await render();

    leaveButton(page)!.click();
    await settle();

    expect(confirmSpy).toHaveBeenCalled();
    expect(removeMember).toHaveBeenCalledWith('c1', 'u2');
    expect(navigate).toHaveBeenCalledWith('/campanyes');
    expect(clear).toHaveBeenCalled();
  });

  it('does nothing when the player cancels', async () => {
    const { page } = await render();
    confirmSpy.mockReturnValue(false);

    leaveButton(page)!.click();
    await settle();

    expect(removeMember).not.toHaveBeenCalled();
  });

  it('sends only one request when the button is clicked twice', async () => {
    const { fixture, page } = await render();
    let finish!: () => void;
    removeMember.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));

    leaveButton(page)!.click();
    await fixture.whenStable();
    expect(leaveButton(page)!.disabled).toBe(true);
    leaveButton(page)!.click();
    finish();
    await settle();

    expect(removeMember).toHaveBeenCalledTimes(1);
  });

  it('shows the error and lets the player try again when leaving fails', async () => {
    const { fixture, page } = await render();
    removeMember.mockRejectedValueOnce(new HttpErrorResponse({ status: 0 }));

    leaveButton(page)!.click();
    await settle();
    await fixture.whenStable();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No s’ha pogut connectar');
    expect(leaveButton(page)!.disabled).toBe(false);
    expect(navigate).not.toHaveBeenCalled();

    leaveButton(page)!.click();
    await settle();
    expect(navigate).toHaveBeenCalledWith('/campanyes');
  });
});