import { ChevronDownIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { TIME_SLOTS, formatSlot } from "./date-time-picker-values";

interface TimeSelectProps extends Omit<
  ComponentProps<"select">,
  "value" | "onChange"
> {
  /** Local time as HH:mm, or empty. */
  value: string;
  onChange: (time: string) => void;
}

export function TimeSelect({ value, onChange, ...props }: TimeSelectProps) {
  // Keeps an existing time that is not one of the usual slots.
  const isCustomTime = value !== "" && !TIME_SLOTS.includes(value);
  const slots = isCustomTime ? [value, ...TIME_SLOTS] : TIME_SLOTS;

  return (
    <div className="relative">
      <select
        {...props}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-11 w-full appearance-none rounded-md border border-input bg-card pr-10 pl-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:inset-ring-1 aria-invalid:inset-ring-destructive aria-invalid:ring-destructive/20 md:text-sm",
          value === "" && "text-muted-foreground",
        )}
      >
        <option value="">Choose a time</option>
        {slots.map((slot) => (
          <option key={slot} value={slot}>
            {formatSlot(slot)}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}
