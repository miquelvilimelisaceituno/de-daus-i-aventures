/**
 * Hora de Madrid → instant UTC (D29: es desa en UTC i es mostra en hora de Madrid).
 * Té en compte l'horari d'estiu: les 18:00 del 19/07/2024 són les 16:00Z i les del 20/12/2024, les 17:00Z.
 */
const madrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** Minuts que Madrid va per davant d'UTC en un instant concret (60 a l'hivern, 120 a l'estiu). */
function madridOffsetMinutes(instant: number): number {
  const parts = Object.fromEntries(madrid.formatToParts(instant).map((p) => [p.type, p.value]));
  const asIfUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return (asIfUtc - instant) / 60_000;
}

/** «2024-07-19» i «18:00» (hora de Madrid) → Date en UTC. */
export function madridToUtc(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const asIfUtc = Date.UTC(year, month - 1, day, hour, minute);
  // Primer amb el desfasament d'aquell moment; si en restar-lo canvia (dia del canvi d'hora), es corregeix.
  const first = asIfUtc - madridOffsetMinutes(asIfUtc) * 60_000;
  return new Date(asIfUtc - madridOffsetMinutes(first) * 60_000);
}