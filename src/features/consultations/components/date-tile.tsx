import { getBrowserTimeZone } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface DateTileProps {
  iso: string;
  isHighlighted: boolean;
}

/** A calendar-page date for quick scanning. The full date is next to it. */
export function DateTile({ iso, isHighlighted }: DateTileProps) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-AU", {
      ...options,
      timeZone: getBrowserTimeZone(),
    }).format(new Date(iso));

  return (
    <div
      aria-hidden
      className={cn(
        "grid w-16 shrink-0 justify-items-center self-start rounded-lg py-2 leading-tight",
        isHighlighted ? "bg-primary text-primary-foreground" : "bg-secondary",
      )}
    >
      <span className="text-xs font-medium">
        {format({ weekday: "short" })}
      </span>
      <span className="text-2xl font-bold">{format({ day: "numeric" })}</span>
      <span className="text-xs font-medium">{format({ month: "short" })}</span>
    </div>
  );
}
