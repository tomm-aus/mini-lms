import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { CreateConsultation } from "../schemas";
import { CONSULTATIONS_KEY } from "./use-consultations";

export function useCreateConsultation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateConsultation) =>
      apiFetch("/consultations", { method: "POST", body }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [CONSULTATIONS_KEY] }),
  });
}
