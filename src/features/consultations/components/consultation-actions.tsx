import type { Consultation } from "../types";
import { CompletionButton } from "./completion-button";
import { MoreActionsMenu } from "./more-actions-menu";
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
    <div className="flex flex-wrap gap-1 border-t bg-muted/40 px-3 py-3 sm:gap-2 sm:px-5">
      <CompletionButton consultation={consultation} onMoved={onMoved} />
      {isScheduled && <RescheduleDialog consultation={consultation} />}
      {isScheduled && (
        <MoreActionsMenu consultation={consultation} onMoved={onMoved} />
      )}
    </div>
  );
}
