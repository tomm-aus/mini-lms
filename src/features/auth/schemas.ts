import { z } from "zod";
import { nameSchema } from "@/lib/name-schema";
import { PASSWORD_RULES } from "./password-rules";

const email = z.email("Enter a valid email address").max(254);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z.object({
  firstName: nameSchema("first name"),
  lastName: nameSchema("last name"),
  email,
  password: z
    .string()
    .min(1, { error: "Create a password", abort: true })
    // Supabase hashes with bcrypt, which only supports 72 bytes. Accents and
    // emoji use more than one byte each.
    .refine((password) => new TextEncoder().encode(password).length <= 72, {
      error: "Use a shorter password (up to 72 characters)",
    })
    .superRefine((password, context) => {
      const unmetRule = PASSWORD_RULES.find(({ isMet }) => !isMet(password));
      if (unmetRule) context.addIssue(unmetRule.error);
    }),
});
