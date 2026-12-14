"use client";

import { ListError } from "@/components/list-error";
import { ListSkeleton } from "@/components/list-skeleton";
import { Button } from "@/components/ui/button";
import { useConsultations } from "../hooks/use-consultations";
import { AdminConsultationsTable } from "./admin-consultations-table";

export function AdminConsultations() {
  const { data, isError, refetch, hasNextPage, fetchNextPage, ...query } =
    useConsultations({ scope: "all" });

  if (isError) return <ListError onRetry={() => refetch()} />;
  if (!data) return <ListSkeleton />;
  if (data.length === 0) {
    return <p className="py-6 text-muted-foreground">No consultations yet.</p>;
  }

  return (
    <div className="grid gap-4">
      <AdminConsultationsTable consultations={data} />
      {hasNextPage && (
        <Button
          variant="outline"
          className="justify-self-center"
          disabled={query.isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          Load more
        </Button>
      )}
    </div>
  );
}
