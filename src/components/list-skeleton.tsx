import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [1, 2, 3];

export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-4 py-2">
      {ROWS.map((row) => (
        <Skeleton key={row} className="h-32" />
      ))}
    </div>
  );
}
