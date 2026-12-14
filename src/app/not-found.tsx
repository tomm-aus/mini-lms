import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { NotFoundMessage } from "@/components/not-found-message";

export const metadata: Metadata = { title: "Page not found | Mini LMS" };

/** For addresses that match no page, so there is no header around it. */
export default function NotFound() {
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-6 p-6">
      <Logo />
      <NotFoundMessage />
    </main>
  );
}
