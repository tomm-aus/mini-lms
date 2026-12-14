import { z } from "zod";

const email = z.email("Enter a valid email address").max(254);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z.object({
  email,
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    // Supabase hashes with bcrypt, which only supports 72 bytes.
    .max(72, "Use 72 characters or fewer"),
});

export type Credentials = z.infer<typeof signupSchema>;
