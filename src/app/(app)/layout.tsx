import { AppHeader } from "@/components/app-header";
import { QueryProvider } from "@/components/query-provider";
import { requirePageUser } from "@/lib/auth/page-guards";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user } = await requirePageUser();

  return (
    <QueryProvider>
      <AppHeader user={user} />
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </QueryProvider>
  );
}
