const ZONE = 'Europe/Madrid';

const dateTimeFormat = new Intl.DateTimeFormat('ca', { timeZone: ZONE, dateStyle: 'full', timeStyle: 'short' });
const timeFormat = new Intl.DateTimeFormat('ca', { timeZone: ZONE, timeStyle: 'short' });

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDateTimeLocal(value: string): string {
  return new Date(value).toISOString();
}