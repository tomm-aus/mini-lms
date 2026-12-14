import { z } from "zod";
import { nameSchema } from "@/lib/name-schema";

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
    .min(8, "Use at least 8 characters")
    // Supabase hashes with bcrypt, which only supports 72 bytes.
    .max(72, "Use 72 characters or fewer"),
});
