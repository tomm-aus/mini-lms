import { LocalDateTime } from "@/components/local-date-time";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import type { Consultation } from "../types";
import { CancelDialog } from "./cancel-dialog";
import { CompletionButton } from "./completion-button";
import { RescheduleDialog } from "./reschedule-dialog";
import { StatusBadge } from "./status-badge";

interface ConsultationCardProps {
  consultation: Consultation;
}

export function ConsultationCard({ consultation }: ConsultationCardProps) {
  const { firstName, lastName, reason, scheduledAt, status } = consultation;
  const isScheduled = status === "scheduled";

  return (
    <Card>
      <CardContent className="grid gap-1 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium">
            <LocalDateTime iso={scheduledAt} />
          </h2>
          <StatusBadge status={status} />
        </div>
        <p className="whitespace-pre-wrap break-words">{reason}</p>
        <p className="break-words text-sm text-muted-foreground">
          {firstName} {lastName}
        </p>
      </CardContent>
      {status !== "cancelled" && (
        <CardFooter className="flex-wrap items-start gap-2 p-5 pt-0">
          <CompletionButton consultation={consultation} />
          {isScheduled && <RescheduleDialog consultation={consultation} />}
          {isScheduled && <CancelDialog consultation={consultation} />}
        </CardFooter>
      )}
    </Card>
  );
}
