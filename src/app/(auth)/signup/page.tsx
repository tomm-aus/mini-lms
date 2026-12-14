import type { Metadata } from "next";
import { CredentialsForm } from "@/features/auth/components/credentials-form";

export const metadata: Metadata = { title: "Sign up | Mini LMS" };

export default function SignupPage() {
  return <CredentialsForm mode="signup" />;
}
