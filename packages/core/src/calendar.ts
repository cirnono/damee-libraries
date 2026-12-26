export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type CalendarRange = { from: string; to: string };

/** A Gregorian calendar date without timezone or clock time. */
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function toCalendarDate(date: Date): string {
  const value = date.toISOString().split("T")[0];
  if (!isCalendarDate(value)) throw new RangeError("Calendar date outside supported range");
  return value;
}

/** ISO date of an explicit Date in the caller's Intl-supported timezone. */
export function businessDateAt(instant: Date, timeZone: string): string {
  if (typeof timeZone !== "string" || !timeZone.trim())
    throw new RangeError("Timezone is required");
  // Intl treats undefined as the current time and coerces other non-Date values.
  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(instant);
  } catch {
    throw new RangeError("Invalid instant");
  }
  if (!Number.isFinite(timestamp)) throw new RangeError("Invalid instant");
  // Fixed Gregorian calendar and Latin digits are serialization settings; UI locale is independent.
  const parts = new Intl.DateTimeFormat("en-US", {
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    era: "short",
  }).formatToParts(timestamp);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? "";
  const value = `${part("year").padStart(4, "0")}-${part("month")}-${part("day")}`;
  if (part("era") !== "AD" || !isCalendarDate(value)) throw new RangeError("Invalid business date");
  return value;
}

/** Full seven-day range with a caller-selected first weekday and optional week offset. */
export function calendarWeekRange(value: string, weekStartsOn: Weekday, offset = 0): CalendarRange {
  if (
    !isCalendarDate(value) ||
    !Number.isInteger(weekStartsOn) ||
    weekStartsOn < 0 ||
    weekStartsOn > 6 ||
    !Number.isSafeInteger(offset * 7) ||
    !Number.isInteger(offset)
  ) {
    throw new RangeError("Invalid calendar week");
  }
  const start = new Date(`${value}T00:00:00Z`);
  const daysSinceStart = (start.getUTCDay() - weekStartsOn + 7) % 7;
  start.setUTCDate(start.getUTCDate() - daysSinceStart + offset * 7);
  const from = toCalendarDate(start);
  start.setUTCDate(start.getUTCDate() + 6);
  return { from, to: toCalendarDate(start) };
}
