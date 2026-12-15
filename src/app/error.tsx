"use client";

import { ErrorMessage } from "@/components/error-message";

/** Shows an error in a layout, for example when Supabase does not answer. */
export default function RootError({ retry }: { retry: () => void }) {
  return (
    <main className="grid min-h-svh place-content-center p-6">
      <ErrorMessage onRetry={retry} />
    </main>
  );
}
