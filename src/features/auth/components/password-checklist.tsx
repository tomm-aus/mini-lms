import { CircleCheckIcon, CircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASSWORD_RULES } from "../password-rules";

interface PasswordChecklistProps {
  password: string;
}

/**
 * Shows each password rule that the password obeys. It changes as the user
 * types.
 */
export function PasswordChecklist({ password }: PasswordChecklistProps) {
  return (
    <ul className="grid gap-1 text-sm">
      {PASSWORD_RULES.map(({ label, isMet }) => {
        const isDone = isMet(password);
        const Icon = isDone ? CircleCheckIcon : CircleIcon;

        return (
          <li
            key={label}
            className={cn(
              "flex items-center gap-2 text-muted-foreground",
              isDone && "font-medium text-success",
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
            {isDone && <span className="sr-only">(done)</span>}
          </li>
        );
      })}
    </ul>
  );
}
