import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Session } from '../../diary/session.model';
import { SessionService } from '../../diary/session.service';
import { fakeResource } from '../../diary/testing/fake-resource';
import { SLOW_AFTER_MS } from '../ideas-data';
import { Idea } from '../ideas.model';
import { IdeasService } from '../ideas.service';
import { IdeasPage } from './ideas-page';

const NEXT: Session = {
  id: 's11',
  number: 11,
  title: 'Tornada a Rivendoll',
  summary: null,
  startsAt: '2026-12-18T17:00:00.000Z',
  endsAt: null,
  status: 'scheduled',
};
const PLAYED: Session = { ...NEXT, id: 's10', number: 10, title: 'La cripta', status: 'played' };
const IDEAS: Idea[] = [
  {
    type: 'combat',
    title: 'El segell de la capitana',
    seed: 'I si porten el seu segell?',
    entities: [
      { name: 'Yrrossa', id: 'e1' },
      { name: 'Ningú Inventat', id: null },
    ],
  },
  { type: 'social', title: 'El que no va dir', seed: 'Què amaga?', entities: [] },
  { type: 'discovery', title: 'La cripta', seed: 'Qui la va obrir?', entities: [] },
];

/** Un IdeasService fals: last() llegeix un signal, i generate() el controla cada test. */
function fakeIdeasService() {
  const saved = signal<Idea[]>([]);
  return {
    saved,
    last: () => saved(),
    generate: vi.fn<(campaignId: string, focus: string) => Promise<Idea[]>>(),
  };
}

describe('IdeasPage', () => {
  let ideas: ReturnType<typeof fakeIdeasService>;

  function render(sessions: Session[] = [PLAYED, NEXT]) {
    ideas = fakeIdeasService();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }) } },
        { provide: SessionService, useValue: { list: () => fakeResource(sessions) } },
        { provide: IdeasService, useValue: ideas },
      ],
    });
    const fixture = TestBed.createComponent(IdeasPage);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const button = () => page.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const textarea = () => page.querySelector<HTMLTextAreaElement>('textarea')!;
    const settle = async () => {
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, page, button, textarea, settle };
  }

  /** Una promesa que el test resol quan vol, per veure la pàgina mentre espera. */
  function pending() {
    let resolve!: (value: Idea[]) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<Idea[]>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  }

  it('shows the next scheduled session with a link to it', () => {
    const { page } = render();

    const link = page.querySelector<HTMLAnchorElement>('.propera a')!;
    expect(link.textContent).toContain('Sessió 11 · Tornada a Rivendoll');
    expect(link.getAttribute('href')).toBe('/c/c1/diari/s11');
  });

  it('says when there is no scheduled session', () => {
    const { page } = render([PLAYED]);

    expect(page.querySelector('.propera')?.textContent).toContain(
      'Encara no hi ha cap sessió programada.',
    );
  });

  it('asks for ideas with the focus and shows the 3 cards', async () => {
    const { page, button, textarea, fixture, settle } = render();
    ideas.generate.mockImplementation(async () => {
      ideas.saved.set(IDEAS);
      return IDEAS;
    });

    textarea().value = 'un combat al desert';
    textarea().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    button().click();
    await settle();

    expect(ideas.generate).toHaveBeenCalledWith('c1', 'un combat al desert');
    const cards = page.querySelectorAll('.idea');
    expect(cards.length).toBe(3);
    expect(cards[0].querySelector('.tipus')?.textContent).toBe('Combat');
    expect(cards[0].querySelector('h2')?.textContent).toBe('El segell de la capitana');
    expect(cards[0].querySelector('.llavor')?.textContent).toBe('I si porten el seu segell?');
    expect((cards[0] as HTMLElement).style.getPropertyValue('--color-tipus')).toBe(
      'var(--c-combat)',
    );
  });

  it('links the entities of the compendium and shows the others as text', async () => {
    const { page, button, settle } = render();
    ideas.generate.mockImplementation(async () => {
      ideas.saved.set(IDEAS);
      return IDEAS;
    });

    button().click();
    await settle();

    const entities = page.querySelector('.idea .entitats')!;
    expect(entities.querySelector('a')?.getAttribute('href')).toBe('/c/c1/compendi/e1');
    expect(entities.querySelector('a')?.textContent).toBe('Yrrossa');
    expect(entities.querySelector('span')?.textContent).toBe('Ningú Inventat');
  });

  it('shows that Claude is working and does not send a second request meanwhile', async () => {
    const { page, button, fixture, settle } = render();
    const request = pending();
    ideas.generate.mockReturnValue(request.promise);

    button().click();
    fixture.detectChanges();

    expect(button().disabled).toBe(true);
    expect(page.querySelector('.pensant')?.textContent).toContain('Claude està pensant…');
    button().click();
    expect(ideas.generate).toHaveBeenCalledTimes(1);

    request.resolve(IDEAS);
    await settle();
    expect(button().disabled).toBe(false);
    expect(page.querySelector('.pensant')).toBeNull();
  });

  it('warns that it can take up to a minute after 15 seconds', async () => {
    vi.useFakeTimers();
    try {
      const { page, button, fixture } = render();
      const request = pending();
      ideas.generate.mockReturnValue(request.promise);

      button().click();
      fixture.detectChanges();
      expect(page.querySelector('.estat .nota')).toBeNull();

      vi.advanceTimersByTime(SLOW_AFTER_MS);
      fixture.detectChanges();
      expect(page.querySelector('.estat .nota')?.textContent).toContain(
        'Pot trigar fins a un minut',
      );

      request.resolve([]);
      await vi.runAllTimersAsync();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the API error, enables the button again and keeps the previous ideas', async () => {
    const { page, button, settle } = render();
    ideas.saved.set(IDEAS);
    ideas.generate.mockRejectedValue(
      new HttpErrorResponse({ status: 503, error: { error: 'La IA no està configurada' } }),
    );

    button().click();
    await settle();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'La IA no està configurada',
    );
    expect(button().disabled).toBe(false);
    expect(page.querySelectorAll('.idea').length).toBe(3);
  });

  it('limits the focus to 300 characters and counts them', () => {
    const { page, textarea, fixture } = render();

    expect(textarea().maxLength).toBe(300);
    textarea().value = 'abc';
    textarea().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelector('.comptador')?.textContent).toBe('3/300');
  });
});
