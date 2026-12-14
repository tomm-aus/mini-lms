import type { Metadata } from "next";
import { connection } from "next/server";
import { Logo } from "@/components/logo";
import { NotFoundMessage } from "@/components/not-found-message";

export const metadata: Metadata = { title: "Page not found | Mini LMS" };

/** For addresses that match no page, so there is no header around it. */
export default async function NotFound() {
  // Rendered per request, because the script policy needs a fresh nonce.
  await connection();

  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-6 p-6">
      <Logo />
      <NotFoundMessage />
    </main>
  );
}
