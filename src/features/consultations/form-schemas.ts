import { z } from "zod";
import { getBrowserTimeZone, localInputToUtc } from "@/lib/dates";
import { consultationDetailsSchema, scheduledAtSchema } from "./schemas";

/**
 * The browser's date input gives a local time with no timezone. This converts
 * it to UTC, then applies the same rules as the API.
 */
const localScheduledAt = z
  .string()
  .min(1, { error: "Choose a date and time", abort: true })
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
