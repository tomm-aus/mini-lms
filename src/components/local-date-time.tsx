"use client";

import { formatInstant, getBrowserTimeZone } from "@/lib/dates";

interface LocalDateTimeProps {
  iso: string;
}

/** Shows an exact time in the viewer's own timezone. */
export function LocalDateTime({ iso }: LocalDateTimeProps) {
  return <time dateTime={iso}>{formatInstant(iso, getBrowserTimeZone())}</time>;
}
