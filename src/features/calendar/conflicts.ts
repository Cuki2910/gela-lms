export function timeRangesOverlap(startAt: Date, durationMinutes: number, existingStartAt: Date, existingDurationMinutes: number | null) {
  const endAt = startAt.getTime() + durationMinutes * 60_000;
  const existingEndAt = existingStartAt.getTime() + (existingDurationMinutes ?? 0) * 60_000;
  return existingStartAt.getTime() < endAt && existingEndAt > startAt.getTime();
}
