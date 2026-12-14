import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { ConsultationPage, ConsultationView } from "../types";

export const CONSULTATIONS_KEY = "consultations";

/** Loads the student's consultations a page at a time. */
export function useConsultations(view: ConsultationView) {
  return useInfiniteQuery({
    queryKey: [CONSULTATIONS_KEY, view],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ view });
      if (pageParam) params.set("cursor", pageParam);
      return apiFetch<ConsultationPage>(`/api/consultations?${params}`);
    },
    getNextPageParam: ({ nextCursor }) => nextCursor,
    select: ({ pages }) => pages.flatMap(({ data }) => data),
  });
}
