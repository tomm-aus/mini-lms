import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import type { UpdateConsultation } from "../schemas";
import type { Consultation } from "../types";
import { CONSULTATIONS_KEY } from "./use-consultations";

/** Reschedules, completes, reopens or cancels one consultation. */
export function useUpdateConsultation(id: string) {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: [CONSULTATIONS_KEY] });

  return useMutation({
    mutationFn: async ({ etag, changes }: UpdateRequest) => {
      const { data } = await apiFetch<{ data: Consultation }>(
        `/consultations/${id}`,
        { method: "PATCH", body: changes, ifMatch: etag },
      );
      return data;
    },
    onSuccess: refresh,
    // After a 412, get the latest version. Then the user can try again.
    onError: (error) => {
      if (error instanceof ApiClientError && error.status === 412) refresh();
    },
  });
}

interface UpdateRequest {
  /** The ETag of the version on the screen. */
  etag: string;
  changes: UpdateConsultation;
}
