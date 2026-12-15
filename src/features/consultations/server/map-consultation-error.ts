import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/api-error";

/** The enforce_consultation_rules trigger raises the LMS codes. */
const CONSULTATION_ERRORS: Record<string, ApiError | undefined> = {
  LMS01: new ApiError(400, "date_in_past", "Choose a time in the future.", {
    fieldErrors: { scheduledAt: ["Choose a time in the future"] },
  }),
  LMS02: new ApiError(
    409,
    "change_not_allowed",
    "This change is not allowed in the consultation's current status.",
  ),
  // Postgres: unique_violation
  "23505": new ApiError(
    409,
    "duplicate_booking",
    "You already have a consultation at this time.",
  ),
};

/**
 * Returns an unknown error without a change. The API logs it and sends a 500.
 */
export function mapConsultationError(error: PostgrestError): Error {
  return CONSULTATION_ERRORS[error.code] ?? error;
}
