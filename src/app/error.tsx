"use client";

import { ErrorMessage } from "@/components/error-message";

/** For errors in the layouts, such as when Supabase cannot be reached. */
export default function RootError({ retry }: { retry: () => void }) {
  return (
    <main className="grid min-h-svh place-content-center p-6">
      <ErrorMessage onRetry={retry} />
    </main>
  );
}
