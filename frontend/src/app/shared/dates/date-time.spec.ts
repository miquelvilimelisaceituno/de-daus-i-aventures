import { formatDateTime, formatTime, fromDateTimeLocal, toDateTimeLocal } from './date-time';

describe('date-time', () => {
  it('formats a date in Madrid time, in Catalan', () => {
    expect(formatDateTime('2026-11-28T17:00:00.000Z')).toBe('dissabte, 28 de novembre del 2026, a les 18:00');
  });

  it('takes summer time into account', () => {
    expect(formatTime('2026-07-04T17:00:00.000Z')).toBe('19:00');
  });

  it('converts between the API and a datetime-local input in the browser time zone', () => {
    const local = new Date(2026, 10, 28, 18, 5);

    expect(toDateTimeLocal(local.toISOString())).toBe('2026-11-28T18:05');
    expect(fromDateTimeLocal('2026-11-28T18:05')).toBe(local.toISOString());
  });

  it('pads months, days, hours and minutes with zeros', () => {
    const local = new Date(2027, 0, 3, 9, 7);

    expect(toDateTimeLocal(local.toISOString())).toBe('2027-01-03T09:07');
  });
});
