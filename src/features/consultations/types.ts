import { z } from "zod";

export const consultationStatusSchema = z.enum([
  "scheduled",
  "completed",
  "cancelled",
]);
export type ConsultationStatus = z.infer<typeof consultationStatusSchema>;

/**
 * "todo" is scheduled consultations, soonest first. "done" is the other
 * consultations, latest first.
 */
export type ConsultationView = "todo" | "done";

/**
 * A consultation, as the API sends it. The names of the database columns stay
 * on the server. These schemas also make the OpenAPI document.
 */
export const consultationSchema = z.object({
  id: z.uuid(),
  firstName: z.string(),
  lastName: z.string(),
  reason: z.string(),
  scheduledAt: z.iso.datetime({ offset: true }),
  status: consultationStatusSchema,
  completedAt: z.iso.datetime({ offset: true }).nullable(),
  cancelledAt: z.iso.datetime({ offset: true }).nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  etag: z.string().meta({
    description: "Send this in the If-Match header to change the consultation.",
    example: '"1"',
  }),
});
export type Consultation = z.infer<typeof consultationSchema>;

export const consultationStatsSchema = z.object({
  upcoming: z.int().min(0),
  overdue: z.int().min(0),
  completed: z.int().min(0),
});
export type ConsultationStats = z.infer<typeof consultationStatsSchema>;

export const consultationPageSchema = z.object({
  data: z.array(consultationSchema),
  nextCursor: z.string().nullable().meta({
    description:
      "Send this as cursor to get the next page. Null on the last page.",
  }),
});
export type ConsultationPage = z.infer<typeof consultationPageSchema>;
