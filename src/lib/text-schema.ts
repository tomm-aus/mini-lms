import { z } from "zod";

/** Postgres text cannot store this invisible character. */
const NULL_CHARACTER = "\0";

export const textSchema = z
  .string()
  .trim()
  .refine((value) => !value.includes(NULL_CHARACTER), {
    error: "Remove the invisible characters",
  });
