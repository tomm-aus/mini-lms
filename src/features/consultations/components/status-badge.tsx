import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { ConsultationStatus } from "../types";

const STATUSES: Record<
  ConsultationStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  scheduled: { label: "Scheduled", variant: "default" },
  completed: { label: "Completed", variant: "secondary" },
  cancelled: { label: "Cancelled", variant: "outline" },
};

interface StatusBadgeProps {
  status: ConsultationStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, variant } = STATUSES[status];
  return <Badge variant={variant}>{label}</Badge>;
}
