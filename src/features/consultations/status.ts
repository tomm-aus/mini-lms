import type { Consultation } from "./types";

/**
 * The consultation is scheduled, but its time is in the past. The app
 * calculates this. The database does not keep it.
 */
export function isOverdue({ status, scheduledAt }: Consultation): boolean {
  return status === "scheduled" && Date.parse(scheduledAt) < Date.now();
}
