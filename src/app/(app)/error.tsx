"use client";

import { ErrorMessage } from "@/components/error-message";

/** Shows an error in a page. The header stays on the screen. */
export default function AppError({ retry }: { retry: () => void }) {
  return (
    <div className="grid flex-1 place-content-center">
      <ErrorMessage onRetry={retry} />
    </div>
  );
}
