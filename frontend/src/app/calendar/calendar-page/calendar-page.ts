import { Component, ViewEncapsulation } from '@angular/core';
import { CalendarOptions, FullCalendarModule } from '@fullcalendar/angular';
import dayGridPlugin from '@fullcalendar/angular/daygrid';
import classicTheme from '@fullcalendar/angular/themes/classic';
import caLocale from 'fullcalendar/locales/ca';

/**
 * Calendari de la campanya (/c/:id/calendari, F5): les sessions en una vista de mes (HU-53).
 * Tota la pàgina es carrega de forma diferida, amb FullCalendar i els seus estils.
 */

@Component({
  imports: [FullCalendarModule],
  selector: 'app-calendar-page',
  styleUrl: './calendar-page.scss',
  templateUrl: './calendar-page.html',
  // Les cel·les del calendari les crea FullCalendar, no la plantilla: amb l'encapsulació per
  // defecte, Angular afegiria [_ngcontent-…] als selectors i els estils no s'hi aplicarien.
  encapsulation: ViewEncapsulation.None,
})
export class CalendarPage {
  protected readonly options: CalendarOptions = {
    plugins: [classicTheme, dayGridPlugin],
    initialView: 'dayGridMonth',
    locale: caLocale,
    // Com a la resta de l'app (D53 §7): les dates es mostren en hora de Madrid.
    timeZone: 'Europe/Madrid',
  };
}
