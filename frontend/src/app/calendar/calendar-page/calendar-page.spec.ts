import { TestBed } from '@angular/core/testing';
import { CalendarPage } from './calendar-page';

describe('CalendarPage', () => {
  it('shows the month view in Catalan', async () => {
    const fixture = TestBed.createComponent(CalendarPage);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.querySelector('h1')?.textContent).toBe('Calendari');
    expect(page.textContent).toContain('dilluns');
  });
});
