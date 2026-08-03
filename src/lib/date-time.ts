const dateParts = (value: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(value);
  return Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
};

export function toDateTimeLocal(value: Date, timeZone: string) {
  const parts = dateParts(value, timeZone);
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function formatDate(value: Date, locale: string, timeZone: string) {
  return new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'medium' }).format(value);
}

export function formatDateTime(value: Date | string | number, locale: string, timeZone: string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function parseDateTimeLocal(value: string, timeZone: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const utc = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
  const offset = (timestamp: number) => {
    const parts = dateParts(new Date(timestamp), timeZone);
    return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second)) - timestamp;
  };
  let timestamp = utc - offset(utc);
  timestamp = utc - offset(timestamp);
  const parsed = new Date(timestamp);
  return toDateTimeLocal(parsed, timeZone) === value ? parsed : null;
}
