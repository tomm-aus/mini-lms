import { z } from "zod";
import { nameSchema } from "@/lib/name-schema";
import { textSchema } from "@/lib/text-schema";

/** Limits match the CHECK constraints on the consultations table. */
export const consultationDetailsSchema = z.object({
  firstName: nameSchema("first name"),
  lastName: nameSchema("last name"),
  reason: textSchema
    .min(1, "Enter a reason")
    .max(1000, "Use 1000 characters or fewer"),
});

// Matches the CHECK constraint. Later dates break formatting and cursors.
const LATEST_DATE = Date.UTC(2100, 0, 1);

// Requires Z or an offset. Without one, the moment would be ambiguous.
export const scheduledAtSchema = z.iso
  .datetime({ offset: true, error: "Enter a valid date and time" })
  .refine((value) => Date.parse(value) > Date.now(), {
    error: "Choose a time in the future",
    abort: true,
  })
  .refine((value) => Date.parse(value) < LATEST_DATE, {
    error: "Choose a date before 2100",
  });

export const createConsultationSchema = consultationDetailsSchema.extend({
  scheduledAt: scheduledAtSchema,
});

/** One change per request: either reschedule, or change status. */
export const updateConsultationSchema = z
  .strictObject({
    scheduledAt: scheduledAtSchema.optional(),
    status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
  })
  .refine((changes) => Object.keys(changes).length === 1, {
    error: "Send either scheduledAt or status",
  });

export const listConsultationsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(500).optional(),
  view: z.enum(["todo", "done"]).optional(),
});

export const listAllConsultationsSchema = listConsultationsSchema.extend({
  search: textSchema.max(100).optional(),
});

export type CreateConsultation = z.infer<typeof createConsultationSchema>;
export type UpdateConsultation = z.infer<typeof updateConsultationSchema>;
