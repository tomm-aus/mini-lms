import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { StudyBackdrop } from "@/components/study-backdrop";
import { getCurrentSession } from "@/lib/auth/session";

export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (await getCurrentSession()) redirect("/");

  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1">
      <div className="relative flex flex-col justify-between gap-10 overflow-hidden bg-primary p-6 text-primary-foreground md:p-10">
        <StudyBackdrop />
        <div className="relative">
          <Logo />
        </div>
        <p className="relative max-w-sm font-display text-3xl leading-tight font-extrabold tracking-tight md:text-5xl">
          Good questions deserve good answers.
        </p>
      </div>
      <div className="flex items-center justify-center p-6">{children}</div>
    </main>
  );
}
