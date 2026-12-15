import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PageControlsProps {
  pageNumber: number;
  /** Do not give this if there is no page in that direction. */
  onPrevious?: () => void;
  onNext?: () => void;
}

export function PageControls({
  pageNumber,
  onPrevious,
  onNext,
}: PageControlsProps) {
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-2 sm:justify-center sm:gap-4"
    >
      <Button variant="outline" disabled={!onPrevious} onClick={onPrevious}>
        <ChevronLeftIcon aria-hidden />
        Previous
      </Button>
      <span role="status" className="text-sm font-medium">
        Page {pageNumber}
      </span>
      <Button variant="outline" disabled={!onNext} onClick={onNext}>
        Next
        <ChevronRightIcon aria-hidden />
      </Button>
    </nav>
  );
}
