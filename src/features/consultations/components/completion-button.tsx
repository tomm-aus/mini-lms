import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import { useUpdateConsultation } from "../hooks/use-update-consultation";
import type { Consultation } from "../types";

interface CompletionButtonProps {
  consultation: Consultation;
}

export function CompletionButton({ consultation }: CompletionButtonProps) {
  const { mutate, isPending, error } = useUpdateConsultation(consultation.id);
  const isCompleted = consultation.status === "completed";

  return (
    <div className="grid gap-1">
      <Button
        size="sm"
        variant={isCompleted ? "outline" : "default"}
        disabled={isPending}
        onClick={() =>
          mutate({ status: isCompleted ? "scheduled" : "completed" })
        }
      >
        {isCompleted ? "Mark incomplete" : "Mark complete"}
      </Button>
      <FormError message={error?.message} />
    </div>
  );
}
