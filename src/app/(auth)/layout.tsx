import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";

export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (await getCurrentSession()) redirect("/");

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      {children}
    </main>
  );
}
