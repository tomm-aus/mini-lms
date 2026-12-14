import { CircleAlertIcon } from "lucide-react";

interface FieldErrorProps {
  /** Links the message to its input through aria-describedby. */
  id: string;
  message?: string;
}

export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;

  return (
    <p
      id={id}
      className="flex items-start gap-1.5 text-sm font-medium text-destructive"
    >
      <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}
