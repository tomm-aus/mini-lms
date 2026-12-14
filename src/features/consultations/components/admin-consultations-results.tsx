import { useRef } from "react";
import { ListError } from "@/components/list-error";
import { ListSkeleton } from "@/components/list-skeleton";
import { PageControls } from "@/components/page-controls";
import type { useCursorPages } from "@/hooks/use-cursor-pages";
import { useAllConsultations } from "../hooks/use-all-consultations";
import { AdminConsultationsTable } from "./admin-consultations-table";

interface AdminConsultationsResultsProps {
  search: string;
  pages: ReturnType<typeof useCursorPages>;
}

export function AdminConsultationsResults({
  search,
  pages,
}: AdminConsultationsResultsProps) {
  const tableRef = useRef<HTMLElement>(null);
  const { data, isError, isPlaceholderData, refetch } = useAllConsultations({
    search,
    cursor: pages.cursor,
  });

  if (isError) return <ListError onRetry={() => refetch()} />;
  if (!data) return <ListSkeleton />;
  if (data.data.length === 0) {
    return (
      <p role="status" className="py-6 text-muted-foreground">
        {search
          ? `No consultations match “${search}”.`
          : "No consultations yet."}
      </p>
    );
  }

  const { nextCursor } = data;
  const isFirstPage = pages.pageNumber === 1;
  // While loading, the old page's cursor must not be used a second time.
  const canGoNext = nextCursor !== null && !isPlaceholderData;

  // Starts the new page from its first row, for keyboard users too.
  const showTableTop = () => {
    tableRef.current?.scrollIntoView({ block: "start" });
    tableRef.current?.focus({ preventScroll: true });
  };
  const showPrevious = () => {
    pages.goToPrevious();
    showTableTop();
  };
  const showNext = () => {
    if (!canGoNext) return;
    pages.goToNext(nextCursor);
    showTableTop();
  };

  return (
    <>
      <AdminConsultationsTable ref={tableRef} consultations={data.data} />
      <PageControls
        pageNumber={pages.pageNumber}
        onPrevious={isFirstPage ? undefined : showPrevious}
        onNext={canGoNext ? showNext : undefined}
      />
    </>
  );
}
