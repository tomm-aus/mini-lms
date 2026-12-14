import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NotFoundMessage() {
  return (
    <div className="grid justify-items-center gap-4 text-center">
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        We can’t find that page
      </h1>
      <p className="text-muted-foreground">
        The link may be wrong, or the page may have moved.
      </p>
      <Button asChild>
        <Link href="/">Go to my home page</Link>
      </Button>
    </div>
  );
}
