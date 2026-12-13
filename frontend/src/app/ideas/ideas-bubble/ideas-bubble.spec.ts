import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { IdeasBubble } from './ideas-bubble';

describe('IdeasBubble', () => {
  it('is a labelled link to the ideas page of the campaign', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CampaignContext, useValue: { campaign: signal({ id: 'c1' }) } },
      ],
    });
    const fixture = TestBed.createComponent(IdeasBubble);
    fixture.detectChanges();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/c/c1/idees');
    expect(link.getAttribute('aria-label')).toBe('Idees per a la propera sessió (IA)');
    expect(link.textContent?.trim()).toBe('✦');
  });
});
