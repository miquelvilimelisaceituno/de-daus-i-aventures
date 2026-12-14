const madrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

function madridOffsetMinutes(instant: number): number {
  const parts = Object.fromEntries(madrid.formatToParts(instant).map((p) => [p.type, p.value]));
  const asIfUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return (asIfUtc - instant) / 60_000;
}

export function madridToUtc(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const asIfUtc = Date.UTC(year, month - 1, day, hour, minute);
  const first = asIfUtc - madridOffsetMinutes(asIfUtc) * 60_000;
  return new Date(asIfUtc - madridOffsetMinutes(first) * 60_000);
}