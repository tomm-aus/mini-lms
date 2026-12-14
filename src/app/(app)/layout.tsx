import { AppHeader } from "@/components/app-header";
import { QueryProvider } from "@/components/query-provider";
import { Toaster } from "@/components/ui/sonner";
import { requirePageUser } from "@/lib/auth/page-guards";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user } = await requirePageUser();

  return (
    <QueryProvider>
      <AppHeader user={user} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
      <Toaster position="bottom-center" />
    </QueryProvider>
  );
}
