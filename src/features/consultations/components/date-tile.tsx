import { getBrowserTimeZone } from "@/lib/dates";

interface DateTileProps {
  iso: string;
}

/** A calendar-page date for quick scanning. The full date is next to it. */
export function DateTile({ iso }: DateTileProps) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-AU", {
      ...options,
      timeZone: getBrowserTimeZone(),
    }).format(new Date(iso));

  return (
    <div
      aria-hidden
      className="grid w-16 shrink-0 justify-items-center self-start rounded-lg bg-secondary py-2 leading-tight"
    >
      <span className="text-xs font-medium">
        {format({ weekday: "short" })}
      </span>
      <span className="text-2xl font-bold">{format({ day: "numeric" })}</span>
      <span className="text-xs font-medium">{format({ month: "short" })}</span>
    </div>
  );
}
