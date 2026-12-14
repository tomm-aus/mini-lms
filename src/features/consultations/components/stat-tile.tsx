import type { LucideIcon } from "lucide-react";

interface StatTileProps {
  Icon: LucideIcon;
  label: string;
  value?: number;
}

export function StatTile({ Icon, label, value }: StatTileProps) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:gap-4">
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary"
      >
        <Icon className="size-5" />
      </span>
      <div className="flex flex-col-reverse">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-2xl leading-tight font-bold tabular-nums">
          {value ?? "–"}
        </span>
      </div>
    </li>
  );
}
