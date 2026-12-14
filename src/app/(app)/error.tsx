"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="grid justify-items-start gap-4">
      <p>Something went wrong.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
