import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { ConsultationPage, ConsultationView } from "../types";

export const CONSULTATIONS_KEY = "consultations";

/** "mine" is the student's own list. "all" needs the read_all permission. */
const PATHS = {
  mine: "/api/consultations",
  all: "/api/admin/consultations",
};

interface ConsultationsOptions {
  scope: keyof typeof PATHS;
  view?: ConsultationView;
}

/** Loads consultations a page at a time. */
export function useConsultations({ scope, view }: ConsultationsOptions) {
  return useInfiniteQuery({
    queryKey: [CONSULTATIONS_KEY, scope, view],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam: cursor }) => {
      const params = new URLSearchParams({
        ...(view && { view }),
        ...(cursor && { cursor }),
      });
      return apiFetch<ConsultationPage>(`${PATHS[scope]}?${params}`);
    },
    getNextPageParam: ({ nextCursor }) => nextCursor,
    select: ({ pages }) => pages.flatMap(({ data }) => data),
  });
}
