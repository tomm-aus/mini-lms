import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { ConsultationPage } from "../types";
import { CONSULTATIONS_KEY } from "./use-consultations";

interface AllConsultationsOptions {
  search: string;
  cursor: string | null;
}

/** Gets one page of the consultations of all students, for admins. */
export function useAllConsultations({
  search,
  cursor,
}: AllConsultationsOptions) {
  return useQuery({
    queryKey: [CONSULTATIONS_KEY, "all", search, cursor],
    queryFn: () => {
      const params = new URLSearchParams({
        ...(search && { search }),
        ...(cursor && { cursor }),
      });
      return apiFetch<ConsultationPage>(`/admin/consultations?${params}`);
    },
    // Keeps the current rows on the screen until the next rows arrive.
    placeholderData: keepPreviousData,
  });
}
