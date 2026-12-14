import { TZDate } from "@date-fns/tz";

const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

/** A named zone such as Australia/Melbourne, which knows its own DST rules. */
export function getBrowserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Turns a datetime-local value, which has no timezone, into an exact UTC time.
 * Returns null if that time never happens, such as 2:30am when DST starts.
 */
export function localInputToUtc(
  value: string,
  timeZone: string,
): string | null {
  const match = LOCAL_INPUT.exec(value);
  if (!match) return null;

  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new TZDate(year, month - 1, day, hour, minute, timeZone);

  // A time skipped by DST, or a date like 31 February, rolls forward.
  const isUnchanged =
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute;
  return isUnchanged ? new Date(date.getTime()).toISOString() : null;
}

/** The reverse of localInputToUtc, for filling in a datetime-local input. */
export function utcToLocalInput(iso: string, timeZone: string): string {
  return new TZDate(iso, timeZone).toISOString().slice(0, 16);
}

/** A short, friendly version for headings, such as "Tomorrow, 4:00 pm". */
export function describeInstant(iso: string, timeZone: string): string {
  const days =
    countDays(iso, timeZone) - countDays(new Date().toISOString(), timeZone);
  const day = relativeDay.format(days, "day");
  const time = new Intl.DateTimeFormat("en-AU", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
  return `${day.charAt(0).toUpperCase()}${day.slice(1)}, ${time}`;
}

const relativeDay = new Intl.RelativeTimeFormat("en-AU", { numeric: "auto" });

/** Counts calendar days, so 11pm today and 1am tomorrow are a day apart. */
function countDays(iso: string, timeZone: string): number {
  const date = new TZDate(iso, timeZone);
  const midnight = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  return midnight / (24 * 60 * 60 * 1000);
}

/** Includes the zone name, so nobody has to guess whose time is shown. */
export function formatInstant(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  }).format(new Date(iso));
}

/** The zone's short name on that date, such as AEDT in summer. */
export function getTimeZoneLabel(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone,
    timeZoneName: "short",
  }).formatToParts(new Date(iso));
  return parts.find(({ type }) => type === "timeZoneName")?.value ?? timeZone;
}
