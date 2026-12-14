import { useRef } from "react";
import { ListError } from "@/components/list-error";
import { ListSkeleton } from "@/components/list-skeleton";
import { PageControls } from "@/components/page-controls";
import type { useCursorPages } from "@/hooks/use-cursor-pages";
import { useAllConsultations } from "../hooks/use-all-consultations";
import { AdminConsultationsTable } from "./admin-consultations-table";

interface AdminConsultationsResultsProps {
  search: string;
  /** True until the latest typing has been applied. */
  isSearchPending: boolean;
  pages: ReturnType<typeof useCursorPages>;
}

export function AdminConsultationsResults({
  search,
  isSearchPending,
  pages,
}: AdminConsultationsResultsProps) {
  const tableRef = useRef<HTMLElement>(null);
  const { data, isError, isPlaceholderData, refetch } = useAllConsultations({
    search,
    cursor: pages.cursor,
  });

  const retryMessage = isError && <ListError onRetry={() => refetch()} />;
  if (!data) return retryMessage || <ListSkeleton />;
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
  // The rows on screen may belong to an earlier page or search. Their cursor
  // would continue from the wrong place.
  const isOutdated = isPlaceholderData || isSearchPending;
  const canGoNext = nextCursor !== null && !isOutdated;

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
      {retryMessage}
      <AdminConsultationsTable ref={tableRef} consultations={data.data} />
      <PageControls
        pageNumber={pages.pageNumber}
        onPrevious={isFirstPage ? undefined : showPrevious}
        onNext={canGoNext ? showNext : undefined}
      />
    </>
  );
}
