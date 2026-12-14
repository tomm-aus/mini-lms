"use client";

import { ErrorMessage } from "@/components/error-message";

/** For errors on a page, so the header stays in place. */
export default function AppError({ retry }: { retry: () => void }) {
  return (
    <div className="grid flex-1 place-content-center">
      <ErrorMessage onRetry={retry} />
    </div>
  );
}
