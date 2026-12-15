import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatTileProps {
  Icon: LucideIcon;
  label: string;
  value?: number;
  /** The class for the background colour. */
  tint: string;
}

export function StatTile({ Icon, label, value, tint }: StatTileProps) {
  return (
    <li
      className={cn(
        "relative grid justify-items-center overflow-hidden rounded-2xl px-2 py-5",
        tint,
      )}
    >
      <Icon
        aria-hidden
        className="absolute -right-4 -bottom-5 size-24 -rotate-12 text-primary/10"
      />
      <span className="relative font-display text-5xl leading-none font-extrabold tabular-nums">
        {value ?? "–"}
      </span>
      <span className="relative mt-2 text-sm font-medium">{label}</span>
    </li>
  );
}
