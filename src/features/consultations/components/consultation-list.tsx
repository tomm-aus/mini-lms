import { useRef, type ReactNode } from "react";
import { ListError } from "@/components/list-error";
import { ListSkeleton } from "@/components/list-skeleton";
import { Button } from "@/components/ui/button";
import { useConsultations } from "../hooks/use-consultations";
import { isOverdue } from "../status";
import type { ConsultationView } from "../types";
import { ConsultationCard } from "./consultation-card";

interface ConsultationListProps {
  view: ConsultationView;
  label: string;
  emptyMessage: string;
  /** Shown below the list. */
  children: ReactNode;
}

export function ConsultationList({
  view,
  label,
  emptyMessage,
  children,
}: ConsultationListProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { data, isError, refetch, hasNextPage, fetchNextPage, ...query } =
    useConsultations(view);

  const retryMessage = isError && <ListError onRetry={() => refetch()} />;
  if (!data) return retryMessage || <ListSkeleton />;

  const next = view === "todo" && data.find((item) => !isOverdue(item));
  // The button just pressed disappears with its card. Without this, keyboard
  // and screen reader users would be sent back to the top of the page.
  const restoreFocus = () => sectionRef.current?.focus();

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-label={label}
      className="grid gap-4 py-2 outline-none"
    >
      {data.length === 0 && (
        <p className="py-6 text-center text-muted-foreground">{emptyMessage}</p>
      )}
      <ul className="grid gap-4">
        {data.map((consultation) => (
          <li key={consultation.id}>
            <ConsultationCard
              consultation={consultation}
              isNext={consultation === next}
              onMoved={restoreFocus}
            />
          </li>
        ))}
      </ul>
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
      {retryMessage}
      {children}
    </section>
  );
}
