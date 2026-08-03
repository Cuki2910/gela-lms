export const DEFAULT_CALENDAR_REMINDER_OFFSETS = [1440, 60] as const;

const MAX_OFFSET_MINUTES = 10_080;
const MAX_OFFSETS = 10;

export function isCalendarReminderOffsets(value: string) {
  const parts = value.split(',').map((part) => part.trim());
  if (!parts.length || parts.length > MAX_OFFSETS || parts.some((part) => !/^[1-9]\d*$/.test(part))) return false;
  const offsets = parts.map(Number);
  return offsets.every((offset) => Number.isSafeInteger(offset) && offset <= MAX_OFFSET_MINUTES) && new Set(offsets).size === offsets.length;
}

export function parseCalendarReminderOffsets(value?: string | null) {
  if (!value || !isCalendarReminderOffsets(value)) return [...DEFAULT_CALENDAR_REMINDER_OFFSETS];
  return value.split(',').map(Number).sort((first, second) => second - first);
}
