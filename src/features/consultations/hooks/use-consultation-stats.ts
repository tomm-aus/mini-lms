import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { ConsultationStats } from "../types";
import { CONSULTATIONS_KEY } from "./use-consultations";

/**
 * Uses the key of the list. Thus each booking change also gets the totals
 * again.
 */
export function useConsultationStats() {
  return useQuery({
    queryKey: [CONSULTATIONS_KEY, "stats"],
    queryFn: () =>
      apiFetch<{ data: ConsultationStats }>("/consultations/stats"),
    select: ({ data }) => data,
  });
}
