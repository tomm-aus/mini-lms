import { GraduationCapIcon } from "lucide-react";

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-xl rounded-bl-none bg-cta text-cta-foreground"
      >
        <GraduationCapIcon className="size-5" />
      </span>
      Mini LMS
    </span>
  );
}
