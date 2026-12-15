import { TZDate } from "@date-fns/tz";

const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

/**
 * A named time zone, for example Australia/Melbourne. It includes its daylight
 * saving rules.
 */
export function getBrowserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Changes a datetime-local value, which has no time zone, to an exact UTC time.
 * Returns null if the time does not exist, for example 2:30 am when daylight
 * saving starts.
 */
export function localInputToUtc(
  value: string,
  timeZone: string,
): string | null {
  const match = LOCAL_INPUT.exec(value);
  if (!match) return null;

  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new TZDate(year, month - 1, day, hour, minute, timeZone);

  // A time that daylight saving skips, or a date like 31 February, moves
  // forward.
  const isUnchanged =
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute;
  return isUnchanged ? new Date(date.getTime()).toISOString() : null;
}

/**
 * The opposite of localInputToUtc. It gives the value for a datetime-local
 * input.
 */
export function utcToLocalInput(iso: string, timeZone: string): string {
  return new TZDate(iso, timeZone).toISOString().slice(0, 16);
}

/** A short version for headings, for example "Tomorrow, 4:00 pm". */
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

/**
 * Counts calendar days. Thus 11 pm today and 1 am tomorrow are one day apart.
 */
function countDays(iso: string, timeZone: string): number {
  const date = new TZDate(iso, timeZone);
  const midnight = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  return midnight / (24 * 60 * 60 * 1000);
}

/**
 * Includes the name of the time zone. Thus the user knows which time zone the
 * page uses.
 */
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

/** The short name of the time zone on that date, for example AEDT in summer. */
export function getTimeZoneLabel(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone,
    timeZoneName: "short",
  }).formatToParts(new Date(iso));
  return parts.find(({ type }) => type === "timeZoneName")?.value ?? timeZone;
}
