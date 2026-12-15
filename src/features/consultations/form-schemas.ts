import { z } from "zod";
import { getBrowserTimeZone, localInputToUtc } from "@/lib/dates";
import { consultationDetailsSchema, scheduledAtSchema } from "./schemas";

function describeMissing(date?: string, time?: string): string {
  if (date) return "Choose a time";
  if (time) return "Choose a date";
  return "Choose a date and a time";
}

/**
 * The date picker gives a local time with no time zone. This schema changes it
 * to UTC. Then it applies the same rules as the API.
 */
const localScheduledAt = z
  .string()
  .superRefine((value, context) => {
    const [date, time] = value.split("T");
    if (date && time) return;
    context.addIssue({ code: "custom", message: describeMissing(date, time) });
  })
  .transform((value, context) => {
    const utc = localInputToUtc(value, getBrowserTimeZone());
    if (utc) return utc;
    context.addIssue("That time does not exist. Choose another.");
    return z.NEVER;
  })
  .pipe(scheduledAtSchema);

export const bookingFormSchema = consultationDetailsSchema.extend({
  scheduledAt: localScheduledAt,
});

export const rescheduleFormSchema = z.object({ scheduledAt: localScheduledAt });
