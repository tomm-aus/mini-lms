import type { Consultation } from "../types";
import { CancelDialog } from "./cancel-dialog";
import { CompletionButton } from "./completion-button";
import { RescheduleDialog } from "./reschedule-dialog";

interface ConsultationActionsProps {
  consultation: Consultation;
  /** Called after the consultation moves to the other tab. */
  onMoved: () => void;
}

export function ConsultationActions({
  consultation,
  onMoved,
}: ConsultationActionsProps) {
  const isScheduled = consultation.status === "scheduled";

  return (
    <div className="flex flex-wrap gap-2 border-t bg-muted/40 px-4 py-3 sm:px-5">
      <CompletionButton consultation={consultation} onMoved={onMoved} />
      {isScheduled && <RescheduleDialog consultation={consultation} />}
      {isScheduled && (
        <CancelDialog consultation={consultation} onMoved={onMoved} />
      )}
    </div>
  );
}
