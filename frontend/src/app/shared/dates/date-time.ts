// Dates amb hora de les sessions (D29): l'API les desa i les retorna en UTC (ISO 8601).

/** Les dates es mostren sempre en hora de Madrid, encara que el navegador sigui en una altra zona. */
const ZONE = 'Europe/Madrid';

const dateTimeFormat = new Intl.DateTimeFormat('ca', { timeZone: ZONE, dateStyle: 'full', timeStyle: 'short' });
const timeFormat = new Intl.DateTimeFormat('ca', { timeZone: ZONE, timeStyle: 'short' });

/** «dissabte, 28 de novembre del 2026, a les 18:00» */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** «21:00» */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * ISO de l'API → valor d'un <input type="datetime-local"> («2026-11-28T18:00»),
 * en l'hora del navegador, que és la que mostra l'input.
 */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Valor d'un <input type="datetime-local"> (hora del navegador) → ISO en UTC per a l'API. */
export function fromDateTimeLocal(value: string): string {
  return new Date(value).toISOString();
}