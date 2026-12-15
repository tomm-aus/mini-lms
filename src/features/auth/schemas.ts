import { z } from "zod";
import { nameSchema } from "@/lib/name-schema";
import { PASSWORD_RULES } from "./password-rules";

const email = z.email("Enter a valid email address").max(254);

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z.strictObject({
  firstName: nameSchema("first name"),
  lastName: nameSchema("last name"),
  email,
  password: z
    .string()
    .min(1, { error: "Create a password", abort: true })
    // Supabase uses bcrypt, which uses only the first 72 bytes. Accents and
    // emoji use more than one byte.
    .refine((password) => new TextEncoder().encode(password).length <= 72, {
      error: "Use a shorter password (up to 72 characters)",
    })
    .superRefine((password, context) => {
      const unmetRule = PASSWORD_RULES.find(({ isMet }) => !isMet(password));
      if (unmetRule) context.addIssue(unmetRule.error);
    }),
});
