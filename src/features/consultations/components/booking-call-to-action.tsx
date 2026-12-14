import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface BookingCallToActionProps {
  Icon: LucideIcon;
  title: string;
  description: string;
  /** The button that opens the booking form. */
  children: ReactNode;
}

export function BookingCallToAction({
  Icon,
  title,
  description,
  children,
}: BookingCallToActionProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border-2 border-dashed border-primary/30 p-5 sm:flex-row sm:items-center">
      <Icon aria-hidden className="size-8 shrink-0 text-primary" />
      <div className="flex-1">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}
