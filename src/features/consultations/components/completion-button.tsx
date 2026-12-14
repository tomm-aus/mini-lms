import { CheckIcon, Undo2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useUpdateConsultation } from "../hooks/use-update-consultation";
import type { Consultation } from "../types";

const ACTIONS = {
  complete: {
    label: "Mark complete",
    Icon: CheckIcon,
    status: "completed",
    undoStatus: "scheduled",
    message: "Marked as complete",
  },
  reopen: {
    label: "Mark incomplete",
    Icon: Undo2Icon,
    status: "scheduled",
    undoStatus: "completed",
    message: "Moved back to Upcoming",
  },
} as const;

interface CompletionButtonProps {
  consultation: Consultation;
  onMoved: () => void;
}

export function CompletionButton({
  consultation,
  onMoved,
}: CompletionButtonProps) {
  const { mutateAsync, isPending } = useUpdateConsultation(consultation.id);
  const isCompleted = consultation.status === "completed";
  const action = isCompleted ? ACTIONS.reopen : ACTIONS.complete;

  const save = async (status: "scheduled" | "completed") => {
    try {
      await mutateAsync({ status });
      return true;
    } catch (error) {
      toast.error((error as Error).message);
      return false;
    }
  };

  const changeStatus = async () => {
    const isSaved = await save(action.status);
    if (!isSaved) return;
    onMoved();
    toast.success(action.message, {
      action: { label: "Undo", onClick: () => save(action.undoStatus) },
    });
  };

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={changeStatus}
    >
      <action.Icon aria-hidden />
      {action.label}
    </Button>
  );
}
