import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { ApiClientError } from "@/lib/api/client";

/**
 * Shows server errors next to their fields. Shows a general error above the
 * button.
 */
export function showApiError<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
): void {
  if (!(error instanceof ApiClientError)) {
    setError("root", { message: "Could not reach the server. Try again." });
    return;
  }

  setError("root", { message: error.message });
  Object.entries(error.fieldErrors).forEach(([field, messages], index) =>
    setError(
      field as FieldPath<Values>,
      { message: messages?.[0] },
      { shouldFocus: index === 0 },
    ),
  );
}
