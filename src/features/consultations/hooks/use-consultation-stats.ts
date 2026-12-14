import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { ConsultationStats } from "../types";
import { CONSULTATIONS_KEY } from "./use-consultations";

/** Shares the list's key, so any booking change refreshes the counts too. */
export function useConsultationStats() {
  return useQuery({
    queryKey: [CONSULTATIONS_KEY, "stats"],
    queryFn: () =>
      apiFetch<{ data: ConsultationStats }>("/api/consultations/stats"),
    select: ({ data }) => data,
  });
}
