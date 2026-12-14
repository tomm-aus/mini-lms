import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { UpdateConsultation } from "../schemas";
import { CONSULTATIONS_KEY } from "./use-consultations";

/** Reschedules, completes, reopens or cancels one consultation. */
export function useUpdateConsultation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateConsultation) =>
      apiFetch(`/api/consultations/${id}`, { method: "PATCH", body }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [CONSULTATIONS_KEY] }),
  });
}
