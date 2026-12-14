import { Button } from "@/components/ui/button";

interface ListErrorProps {
  onRetry: () => void;
}

export function ListError({ onRetry }: ListErrorProps) {
  return (
    <div role="alert" className="grid justify-items-start gap-4 py-8">
      <p>Could not load consultations.</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
