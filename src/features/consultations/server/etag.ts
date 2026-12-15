import "server-only";
import { ApiError } from "@/lib/api/api-error";

/** Makes a strong ETag from the version number, for example "3". */
export function toEtag(version: number): string {
  return `"${version}"`;
}

/**
 * Reads the version from the If-Match header. Returns null for "*", which
 * matches each version, as RFC 9110 specifies. Throws 428 if the header is
 * missing. Throws 412 if the value is not a valid ETag.
 */
export function readIfMatch(request: Request): number | null {
  const header = request.headers.get("if-match");
  if (!header) {
    throw new ApiError(
      428,
      "precondition_required",
      "Send the If-Match header with the consultation's ETag.",
    );
  }

  if (header.trim() === "*") return null;

  const match = /^"(\d{1,9})"$/.exec(header.trim());
  if (!match) throw editConflict();
  return Number(match[1]);
}

export function editConflict(): ApiError {
  return new ApiError(
    412,
    "edit_conflict",
    "This consultation changed after you loaded it. Check it and try again.",
  );
}
