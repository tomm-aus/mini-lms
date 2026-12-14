import { useState } from "react";

/**
 * Remembers the cursor of each page visited. A cursor only points forward, so
 * going back means reusing the one before it.
 */
export function useCursorPages() {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);

  return {
    cursor: cursors[cursors.length - 1],
    pageNumber: cursors.length,
    goToNext: (cursor: string) => setCursors([...cursors, cursor]),
    goToPrevious: () => setCursors(cursors.slice(0, -1)),
    reset: () => setCursors([null]),
  };
}
