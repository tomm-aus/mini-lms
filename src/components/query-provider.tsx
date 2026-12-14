"use client";

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ApiClientError } from "@/lib/api/client";

const MAX_RETRIES = 2;
/** Stops a reload every time someone returns to the tab. Changes still show at once. */
const STALE_TIME_IN_MS = 30_000;

/** Lives in the logged-in layout, so cached data is dropped on logout. */
export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [queryClient] = useState(() => {
    const onError = (error: Error) => {
      if (!isSessionExpired(error)) return;
      router.replace("/login");
      router.refresh();
    };

    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: {
        queries: { retry: shouldRetry, staleTime: STALE_TIME_IN_MS },
      },
    });
  });

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function isSessionExpired(error: Error): boolean {
  return error instanceof ApiClientError && error.code === "unauthenticated";
}

/** Retrying a 4xx would only get the same answer again. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const isClientError = error instanceof ApiClientError && error.status < 500;
  return !isClientError && failureCount < MAX_RETRIES;
}
