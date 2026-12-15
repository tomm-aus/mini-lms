import type { Metadata } from "next";
import { connection } from "next/server";
import { Logo } from "@/components/logo";
import { NotFoundMessage } from "@/components/not-found-message";

export const metadata: Metadata = { title: "Page not found | Mini LMS" };

/** Shows when no page has the address. This page has no header. */
export default async function NotFound() {
  // Next.js makes this page for each request, because the script policy needs a
  // new nonce.
  await connection();

  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-6 p-6">
      <Logo />
      <NotFoundMessage />
    </main>
  );
}
