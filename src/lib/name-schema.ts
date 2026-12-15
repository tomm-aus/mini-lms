import { textSchema } from "./text-schema";

/** Signup and bookings use this schema. Thus both accept the same names. */
export function nameSchema(label: string) {
  return textSchema
    .min(1, `Enter a ${label}`)
    .max(100, "Use 100 characters or fewer");
}
