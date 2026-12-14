import { formatInstant, getBrowserTimeZone } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface DateTileProps {
  iso: string;
  isHighlighted: boolean;
}

/** A calendar-page date. Screen readers get the full date instead. */
export function DateTile({ iso, isHighlighted }: DateTileProps) {
  const timeZone = getBrowserTimeZone();
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-AU", { ...options, timeZone }).format(
      new Date(iso),
    );

  return (
    <time
      dateTime={iso}
      className={cn(
        "w-18 shrink-0 self-start overflow-hidden rounded-xl border text-center",
        isHighlighted && "border-primary",
      )}
    >
      <span className="sr-only">{formatInstant(iso, timeZone)}</span>
      <span aria-hidden className="grid leading-tight">
        <span
          className={cn(
            "bg-secondary py-1 text-xs font-semibold uppercase",
            isHighlighted && "bg-primary text-primary-foreground",
          )}
        >
          {format({ month: "short" })}
        </span>
        <span className="pt-1 font-display text-3xl font-extrabold">
          {format({ day: "numeric" })}
        </span>
        <span className="pb-1.5 text-xs font-medium text-muted-foreground">
          {format({ weekday: "short" })}
        </span>
      </span>
    </time>
  );
}
