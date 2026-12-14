import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found | Mini LMS" };

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-4 p-6 text-center">
      <Logo />
      <h1 className="font-display text-4xl font-extrabold tracking-tight">
        We can’t find that page
      </h1>
      <p className="text-muted-foreground">
        The link may be wrong, or the page may have moved.
      </p>
      <Button asChild>
        <Link href="/">Go to my home page</Link>
      </Button>
    </main>
  );
}
