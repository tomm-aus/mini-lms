import { useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { FieldError } from "./field-error";

interface ControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

interface FormFieldProps {
  label: string;
  error?: string;
  /** Help text that always shows below the input. */
  hint?: ReactNode;
  className?: string;
  /**
   * Gets the props that connect the input to its label, error and help text.
   */
  children: (control: ControlProps) => ReactNode;
}

export function FormField({
  label,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean);

  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy.join(" ") || undefined,
      })}
      <FieldError id={errorId} message={error} />
      {hint && <div id={hintId}>{hint}</div>}
    </div>
  );
}
