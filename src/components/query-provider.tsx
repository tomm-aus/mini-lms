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
/**
 * Stops a reload each time the user goes back to the tab. Changes still show
 * immediately.
 */
const STALE_TIME_IN_MS = 30_000;

/** This is in the logged-in layout. Thus logout removes the cached data. */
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
  return error instanceof ApiClientError && error.status === 401;
}

/** Do not try a 4xx again. The answer does not change. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const isClientError = error instanceof ApiClientError && error.status < 500;
  return !isClientError && failureCount < MAX_RETRIES;
}
