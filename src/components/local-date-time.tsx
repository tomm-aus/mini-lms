"use client";

import { formatInstant, getBrowserTimeZone } from "@/lib/dates";

interface LocalDateTimeProps {
  iso: string;
}

/** Shows an exact time in the time zone of the user. */
export function LocalDateTime({ iso }: LocalDateTimeProps) {
  return <time dateTime={iso}>{formatInstant(iso, getBrowserTimeZone())}</time>;
}
