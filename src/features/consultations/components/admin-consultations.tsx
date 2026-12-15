"use client";

import { useState } from "react";
import { SearchInput } from "@/components/search-input";
import { useCursorPages } from "@/hooks/use-cursor-pages";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { AdminConsultationsResults } from "./admin-consultations-results";

export function AdminConsultations() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim());
  const pages = useCursorPages();

  const changeSearch = (value: string) => {
    setSearchInput(value);
    // A cursor is for one search. A new search starts from the first page.
    pages.reset();
  };

  return (
    <div className="grid gap-4">
      <SearchInput
        label="Search by name or reason"
        placeholder="e.g. Ada or essay"
        value={searchInput}
        onChange={changeSearch}
      />
      <AdminConsultationsResults
        search={search}
        isSearchPending={search !== searchInput.trim()}
        pages={pages}
      />
    </div>
  );
}
