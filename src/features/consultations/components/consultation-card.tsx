import { CalendarIcon, UserIcon } from "lucide-react";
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

/** Reads in order of importance: when, what, the details, then actions. */
export function ConsultationCard({
  consultation,
  isNext,
  onMoved,
}: ConsultationCardProps) {
  const { firstName, lastName, reason, scheduledAt, status } = consultation;
  // "Scheduled" is obvious under Upcoming, so only show a status that adds something.
  const showStatus = status !== "scheduled" || isOverdue(consultation);

  return (
    <Card className={cn("gap-0 overflow-hidden py-0", isNext && "shadow-md")}>
      <div className="flex gap-4 p-4 sm:p-5">
        <DateTile iso={scheduledAt} isHighlighted={isNext} />
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold tracking-tight">
              {describeInstant(scheduledAt, getBrowserTimeZone())}
            </h2>
            {isNext && <Badge>Next up</Badge>}
            {showStatus && <StatusBadge consultation={consultation} />}
          </div>
          <p className="font-medium break-words whitespace-pre-wrap">
            {reason}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarIcon aria-hidden className="size-4 shrink-0" />
              <LocalDateTime iso={scheduledAt} />
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <UserIcon aria-hidden className="size-4 shrink-0" />
              <span className="min-w-0 break-words">
                {firstName} {lastName}
              </span>
            </span>
          </div>
        </div>
      </div>
      {status !== "cancelled" && (
        <ConsultationActions consultation={consultation} onMoved={onMoved} />
      )}
    </Card>
  );
}
