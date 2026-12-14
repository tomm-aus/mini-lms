import type { Consultation } from "./types";

/** Still scheduled, but its time has passed. Worked out, never stored. */
export function isOverdue({ status, scheduledAt }: Consultation): boolean {
  return status === "scheduled" && Date.parse(scheduledAt) < Date.now();
}
