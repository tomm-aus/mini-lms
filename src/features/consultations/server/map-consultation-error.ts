import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/api-error";

/** LMS codes are raised by the enforce_consultation_rules trigger. */
const CONSULTATION_ERRORS: Record<string, ApiError | undefined> = {
  LMS01: new ApiError(400, "date_in_past", "Choose a time in the future.", {
    scheduledAt: ["Choose a time in the future"],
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

/** Unknown errors are returned as they are, and become a logged 500. */
export function mapConsultationError(error: PostgrestError): Error {
  return CONSULTATION_ERRORS[error.code] ?? error;
}
