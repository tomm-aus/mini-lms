import type { Metadata } from "next";
import { CredentialsForm } from "@/features/auth/components/credentials-form";

export const metadata: Metadata = { title: "Log in | Mini LMS" };

export default function LoginPage() {
  return <CredentialsForm mode="login" />;
}
