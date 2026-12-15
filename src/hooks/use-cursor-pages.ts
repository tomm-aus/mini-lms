import { useState } from "react";

/**
 * Keeps the cursor of each page that the user opened. A cursor goes only
 * forward. To go back, use the previous cursor again.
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
