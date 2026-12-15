import { TriangleAlertIcon } from "lucide-react";

interface FormErrorProps {
  message?: string;
}

/**
 * Shows a problem with the whole form. FieldError shows a problem with one
 * field.
 */
export function FormError({ message }: FormErrorProps) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm font-medium text-destructive"
    >
      <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}
