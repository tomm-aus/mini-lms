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

  const save = async (etag: string, status: "scheduled" | "completed") => {
    try {
      return await mutateAsync({ etag, changes: { status } });
    } catch (error) {
      toast.error((error as Error).message);
      return null;
    }
  };

  const changeStatus = async () => {
    const saved = await save(consultation.etag, action.status);
    if (!saved) return;
    onMoved();
    // Undo starts from the new version. Thus it uses the new ETag.
    const undo = () => save(saved.etag, action.undoStatus);
    toast.success(action.message, { action: { label: "Undo", onClick: undo } });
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
