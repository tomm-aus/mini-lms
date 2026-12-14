import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api/api-error";
import type { Database } from "@/lib/supabase/database.types";
import type { DatabaseClient } from "@/lib/supabase/server";
import type { CreateConsultation, UpdateConsultation } from "../schemas";
import type {
  Consultation,
  ConsultationPage,
  ConsultationStats,
  ConsultationStatus,
  ConsultationView,
} from "../types";
import { decodeCursor, encodeCursor, type Cursor } from "./cursor";
import { mapConsultationError } from "./map-consultation-error";

type Tables = Database["public"]["Tables"];
type ConsultationUpdate = Tables["consultations"]["Update"];
type ConsultationRow = Omit<
  Tables["consultations"]["Row"],
  "student_id" | "updated_at" | "search_text"
>;

const COLUMNS =
  "id, first_name, last_name, reason, scheduled_at, status, completed_at, cancelled_at, created_at";

const VIEWS: Record<
  ConsultationView,
  { statuses: ConsultationStatus[]; soonestFirst: boolean }
> = {
  todo: { statuses: ["scheduled"], soonestFirst: true },
  done: { statuses: ["completed", "cancelled"], soonestFirst: false },
};

interface ListOptions {
  limit: number;
  cursor?: string;
  /** Leave out for every status, latest first. */
  view?: ConsultationView;
  /** Matches part of a name or reason, ignoring case. */
  search?: string;
  /** Leave out to list every consultation the user is allowed to see. */
  studentId?: string;
}

/**
 * Cursor pagination: continues from the last row seen, so deep pages are as
 * fast as the first. Offset pagination slows down the further you go.
 */
export async function listConsultations(
  supabase: DatabaseClient,
  { limit, cursor, view, search, studentId }: ListOptions,
): Promise<ConsultationPage> {
  const filter = view && VIEWS[view];
  const ascending = filter?.soonestFirst ?? false;

  let query = supabase
    .from("consultations")
    .select(COLUMNS)
    .order("scheduled_at", { ascending })
    .order("id", { ascending })
    // One extra row tells us whether there is another page.
    .limit(limit + 1);

  if (studentId) query = query.eq("student_id", studentId);
  if (search) query = query.ilike("search_text", toLikePattern(search));
  if (filter) query = query.in("status", filter.statuses);
  if (cursor) {
    const position = decodeCursor(cursor);
    query = query
      // Lets Postgres jump to this point in the index. With only the filter
      // below, it would read every earlier row first.
      .filter("scheduled_at", ascending ? "gte" : "lte", position.scheduledAt)
      .or(rowsAfter(position, ascending));
  }

  const { data: rows, error } = await query;
  if (error) throw error;

  const data = rows.slice(0, limit).map(toConsultation);
  const last = data.at(-1);
  const hasMore = rows.length > limit;
  return { data, nextCursor: hasMore && last ? encodeCursor(last) : null };
}

/**
 * Counts the user's own consultations in the database, so the totals are right
 * whatever has been loaded.
 */
export async function getConsultationStats(
  supabase: DatabaseClient,
): Promise<ConsultationStats> {
  const { data, error } = await supabase.rpc("my_consultation_stats").single();
  if (error) throw error;

  return data;
}

export async function createConsultation(
  supabase: DatabaseClient,
  input: CreateConsultation,
): Promise<Consultation> {
  // student_id is not sent: the database fills it in from the user's token.
  const { data, error } = await supabase
    .from("consultations")
    .insert({
      first_name: input.firstName,
      last_name: input.lastName,
      reason: input.reason,
      scheduled_at: input.scheduledAt,
    })
    .select(COLUMNS)
    .single();
  if (error) throw mapConsultationError(error);

  return toConsultation(data);
}

export async function updateConsultation(
  supabase: DatabaseClient,
  id: string,
  input: UpdateConsultation,
): Promise<Consultation> {
  if (!z.uuid().safeParse(id).success) throw notFound();

  const { data, error } = await supabase
    .from("consultations")
    .update(toUpdate(input))
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw mapConsultationError(error);
  // RLS hides other students' rows, so theirs look the same as missing ones.
  if (!data) throw notFound();

  return toConsultation(data);
}

/** Matches rows sorted after the cursor, using id to separate equal times. */
function rowsAfter({ scheduledAt, id }: Cursor, ascending: boolean): string {
  const after = ascending ? "gt" : "lt";
  return `scheduled_at.${after}."${scheduledAt}",and(scheduled_at.eq."${scheduledAt}",id.${after}.${id})`;
}

/**
 * Makes wildcards in the user's text match literally. "*" cannot be escaped,
 * because Supabase treats it as "%", so it matches any one character instead.
 */
function toLikePattern(search: string): string {
  const literal = search.replace(/[\\%_]/g, "\\$&").replaceAll("*", "_");
  return `%${literal}%`;
}

/** Only one is ever set. Undefined fields are left out of the request. */
function toUpdate({
  scheduledAt,
  status,
}: UpdateConsultation): ConsultationUpdate {
  return { scheduled_at: scheduledAt, status };
}

function notFound(): ApiError {
  return new ApiError(404, "not_found", "Consultation not found.");
}

function toConsultation(row: ConsultationRow): Consultation {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    reason: row.reason,
    scheduledAt: row.scheduled_at,
    status: row.status,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
  };
}
