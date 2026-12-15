import type { Modifiers } from "react-day-picker";

const FIRST_HOUR = 7;
const LAST_HOUR = 21;

const pad = (value: number) => String(value).padStart(2, "0");

/** Each half hour from 7:00 am to 9:00 pm, as HH:mm. */
export const TIME_SLOTS = Array.from(
  { length: (LAST_HOUR - FIRST_HOUR) * 2 + 1 },
  (_, index) =>
    `${pad(FIRST_HOUR + Math.floor(index / 2))}:${index % 2 ? "30" : "00"}`,
);

/** Changes "16:30" to "4:30 pm". */
export function formatSlot(slot: string): string {
  const [hour, minute] = slot.split(":").map(Number);
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? "am" : "pm"}`;
}

/**
 * The calendar uses Date objects at local midnight. This function makes the
 * Date from its parts. new Date("2027-01-10") gives midnight UTC, which can be
 * a different day.
 */
export function toCalendarDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toDateValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Screen readers read this for each day. It includes the number on the button.
 */
export function describeDay(
  date: Date,
  { today, selected }: Modifiers,
): string {
  const fullDate = date.toLocaleDateString("en-AU", { dateStyle: "full" });
  return [today && "Today", fullDate, selected && "selected"]
    .filter(Boolean)
    .join(", ");
}
