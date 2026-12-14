"use client";

import { Button } from "@/components/ui/button";

interface ErrorMessageProps {
  onRetry: () => void;
}

export function ErrorMessage({ onRetry }: ErrorMessageProps) {
  return (
    <div role="alert" className="grid justify-items-center gap-4 text-center">
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        Something went wrong
      </h1>
      <p className="text-muted-foreground">
        It’s a problem on our side. Wait a moment, then try again.
      </p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
