import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { isOverdue } from "../status";
import type { Consultation } from "../types";

type BadgeStyle = {
  label: string;
  variant: ComponentProps<typeof Badge>["variant"];
};

const STATUSES: Record<Consultation["status"], BadgeStyle> = {
  scheduled: { label: "Scheduled", variant: "outline" },
  completed: { label: "Completed", variant: "default" },
  cancelled: { label: "Cancelled", variant: "secondary" },
};
const OVERDUE: BadgeStyle = { label: "Overdue", variant: "destructive" };

interface StatusBadgeProps {
  consultation: Consultation;
}

export function StatusBadge({ consultation }: StatusBadgeProps) {
  const isLate = isOverdue(consultation);
  const { label, variant } = isLate ? OVERDUE : STATUSES[consultation.status];
  return <Badge variant={variant}>{label}</Badge>;
}
