import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { Encounter } from '../encounter.model';
import { EMBOSCADA, TAVERNA } from '../testing/fake-resource';
import { EncounterCard } from './encounter-card';

@Component({
  selector: 'app-test-encounter-card-host',
  imports: [EncounterCard],
  template: `<app-encounter-card [encounter]="encounter"><button type="button">Acció</button></app-encounter-card>`,
})
class TestHost {
  encounter = TAVERNA;
}

describe('EncounterCard', () => {
  function configure() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }) } }],
    });
  }

  function render(encounter: Encounter, showSession = false) {
    configure();
    const fixture = TestBed.createComponent(EncounterCard);
    fixture.componentRef.setInput('encounter', encounter);
    fixture.componentRef.setInput('showSession', showSession);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const hrefs = (page: HTMLElement, selector: string) =>
    [...page.querySelectorAll<HTMLAnchorElement>(selector)].map((a) => a.getAttribute('href'));

  it('shows the title, the type, the description and a planned tag', () => {
    const page = render(EMBOSCADA);

    expect(page.querySelector('h3')?.textContent).toBe('Emboscada al pont');
    expect([...page.querySelectorAll('.etiqueta')].map((e) => e.textContent)).toEqual(['Combat', 'Planificat']);
    expect(page.querySelector('.descripcio')?.textContent).toBe('Els bandits surten de la boira.\nSón sis.');
    expect(page.querySelector('.planificat')).not.toBeNull();
  });

  it('links the location and the participants to the compendium, marking the secret ones', () => {
    const page = render(EMBOSCADA);

    expect(hrefs(page, '.detall a')).toEqual(['/c/c1/compendi/e1', '/c/c1/compendi/e2', '/c/c1/compendi/e3']);
    const [location, participants] = [...page.querySelectorAll('.detall')].map((d) => d.textContent?.replace(/\s+/g, ' ').trim());
    expect(location).toBe('Lloc: El pont de Ponent');
    expect(participants).toBe('Participants: Brugal el Vell, La Mà Negra');
    expect(page.querySelector('.secreta')?.textContent).toBe('La Mà Negra');
  });

  it('a played encounter without location, participants or description shows only the title and type', () => {
    const page = render(TAVERNA);

    expect([...page.querySelectorAll('.etiqueta')].map((e) => e.textContent)).toEqual(['Social']);
    expect(page.querySelector('.detall')).toBeNull();
    expect(page.querySelector('.descripcio')).toBeNull();
    expect(page.querySelector('.planificat')).toBeNull();
  });

  it('shows the session with a link only when asked', () => {
    expect(render(TAVERNA).querySelector('.sessio')).toBeNull();
    TestBed.resetTestingModule();

    const page = render(TAVERNA, true);
    expect(page.querySelector('.sessio')?.textContent?.trim()).toBe('Sessió 3 · El pont de Ponent');
    expect(hrefs(page, '.sessio a')).toEqual(['/c/c1/diari/s3']);
  });

  it('links the title to the page of the encounter, unless told not to', () => {
    expect(hrefs(render(EMBOSCADA), 'h3 a')).toEqual(['/c/c1/encontres/en1']);
    TestBed.resetTestingModule();

    configure();
    const fixture = TestBed.createComponent(EncounterCard);
    fixture.componentRef.setInput('encounter', EMBOSCADA);
    fixture.componentRef.setInput('linkTitle', false);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h3 a')).toBeNull();
    expect(page.querySelector('h3')?.textContent).toBe('Emboscada al pont');
  });

  it('shows the actions it receives as content', () => {
    configure();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('article button')?.textContent).toBe('Acció');
  });
});
