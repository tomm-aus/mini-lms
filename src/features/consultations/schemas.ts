import { z } from "zod";

/** Limits match the CHECK constraints on the consultations table. */
const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter a ${label}`)
    .max(100, "Use 100 characters or fewer");

export const consultationDetailsSchema = z.object({
  firstName: name("first name"),
  lastName: name("last name"),
  reason: z
    .string()
    .trim()
    .min(1, "Enter a reason")
    .max(1000, "Use 1000 characters or fewer"),
});

// Requires Z or an offset. Without one, the moment would be ambiguous.
export const scheduledAtSchema = z.iso
  .datetime({ offset: true, error: "Enter a valid date and time" })
  .refine((value) => Date.parse(value) > Date.now(), {
    error: "Choose a time in the future",
    abort: true,
  });

export const createConsultationSchema = consultationDetailsSchema.extend({
  scheduledAt: scheduledAtSchema,
});

/** One change per request: either reschedule, or change status. */
export const updateConsultationSchema = z.union([
  z.strictObject({ scheduledAt: scheduledAtSchema }),
  z.strictObject({ status: z.enum(["scheduled", "completed", "cancelled"]) }),
]);

export const listConsultationsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(500).optional(),
  view: z.enum(["todo", "done"]).optional(),
});

export type CreateConsultation = z.infer<typeof createConsultationSchema>;
export type UpdateConsultation = z.infer<typeof updateConsultationSchema>;
