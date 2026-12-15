import { UserIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  describeInstant,
  getBrowserTimeZone,
  getTimeZoneLabel,
} from "@/lib/dates";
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

/**
 * Shows the most important data first: when, what, the details, then the
 * actions.
 */
export function ConsultationCard({
  consultation,
  isNext,
  onMoved,
}: ConsultationCardProps) {
  const { firstName, lastName, reason, scheduledAt, status } = consultation;
  const timeZone = getBrowserTimeZone();
  // Under Upcoming, all items are scheduled. Thus show only a different status.
  const showStatus = status !== "scheduled" || isOverdue(consultation);

  return (
    <Card className={cn("gap-0 overflow-hidden py-0", isNext && "shadow-md")}>
      <div className="flex gap-4 p-4 sm:p-5">
        <DateTile iso={scheduledAt} isHighlighted={isNext} />
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {describeInstant(scheduledAt, timeZone)}{" "}
              <span className="text-sm font-medium tracking-normal text-muted-foreground">
                {getTimeZoneLabel(scheduledAt, timeZone)}
              </span>
            </h2>
            {isNext && <Badge>Next up</Badge>}
            {showStatus && <StatusBadge consultation={consultation} />}
          </div>
          <p className="font-medium break-words whitespace-pre-wrap">
            {reason}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <UserIcon aria-hidden className="size-4 shrink-0" />
            <span className="min-w-0 break-words">
              {firstName} {lastName}
            </span>
          </p>
        </div>
      </div>
      {status !== "cancelled" && (
        <ConsultationActions consultation={consultation} onMoved={onMoved} />
      )}
    </Card>
  );
}
