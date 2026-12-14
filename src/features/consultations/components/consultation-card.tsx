import { LocalDateTime } from "@/components/local-date-time";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { describeInstant, getBrowserTimeZone } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { isOverdue } from "../status";
import type { Consultation } from "../types";
import { ConsultationActions } from "./consultation-actions";
import { DateTile } from "./date-tile";
import { StatusBadge } from "./status-badge";

interface ConsultationCardProps {
  consultation: Consultation;
  isNext: boolean;
  onMoved: () => void;
}

export function ConsultationCard({
  consultation,
  isNext,
  onMoved,
}: ConsultationCardProps) {
  const { firstName, lastName, reason, scheduledAt, status } = consultation;
  // "Scheduled" is obvious under Upcoming, so only show a status that adds something.
  const showStatus = status !== "scheduled" || isOverdue(consultation);

  return (
    <Card
      className={cn(
        "flex-row gap-4 p-4 sm:p-5",
        isNext && "border-2 border-primary",
      )}
    >
      <DateTile iso={scheduledAt} />
      <div className="grid min-w-0 flex-1 gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">
            {describeInstant(scheduledAt, getBrowserTimeZone())}
          </h2>
          {isNext && <Badge>Next up</Badge>}
          {showStatus && <StatusBadge consultation={consultation} />}
        </div>
        <p className="text-sm text-muted-foreground">
          <LocalDateTime iso={scheduledAt} />
        </p>
        <p className="mt-1 break-words whitespace-pre-wrap">{reason}</p>
        <p className="text-sm break-words text-muted-foreground">
          For {firstName} {lastName}
        </p>
        {status !== "cancelled" && (
          <ConsultationActions consultation={consultation} onMoved={onMoved} />
        )}
      </div>
    </Card>
  );
}
