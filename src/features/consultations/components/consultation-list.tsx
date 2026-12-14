import { ListError } from "@/components/list-error";
import { ListSkeleton } from "@/components/list-skeleton";
import { Button } from "@/components/ui/button";
import { useConsultations } from "../hooks/use-consultations";
import type { ConsultationView } from "../types";
import { ConsultationCard } from "./consultation-card";

interface ConsultationListProps {
  view: ConsultationView;
  emptyMessage: string;
}

export function ConsultationList({
  view,
  emptyMessage,
}: ConsultationListProps) {
  const {
    data: consultations,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useConsultations(view);

  if (isError) return <ListError onRetry={() => refetch()} />;
  if (!consultations) return <ListSkeleton />;
  if (consultations.length === 0) {
    return <p className="py-8 text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="grid gap-4 py-2">
      <ul className="grid gap-4">
        {consultations.map((consultation) => (
          <li key={consultation.id}>
            <ConsultationCard consultation={consultation} />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <Button
          variant="outline"
          className="justify-self-center"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          Load more
        </Button>
      )}
    </div>
  );
}
