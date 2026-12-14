import { AppHeader } from "@/components/app-header";
import { QueryProvider } from "@/components/query-provider";
import { Toaster } from "@/components/ui/sonner";
import { UserMenu } from "@/features/auth/components/user-menu";
import { requirePageUser } from "@/lib/auth/page-guards";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user } = await requirePageUser();

  return (
    <QueryProvider>
      <div className="flex min-h-svh flex-col">
        <AppHeader user={user}>
          <UserMenu
            name={`${user.firstName} ${user.lastName}`.trim()}
            email={user.email}
          />
        </AppHeader>
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6">
          {children}
        </main>
      </div>
      <Toaster position="bottom-center" />
    </QueryProvider>
  );
}
