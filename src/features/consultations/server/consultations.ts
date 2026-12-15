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
import { editConflict, toEtag } from "./etag";
import { decodeCursor, encodeCursor, type Cursor } from "./cursor";
import { mapConsultationError } from "./map-consultation-error";

type Tables = Database["public"]["Tables"];
type ConsultationUpdate = Tables["consultations"]["Update"];
type ConsultationRow = Omit<
  Tables["consultations"]["Row"],
  "student_id" | "updated_at" | "search_text"
>;

const COLUMNS =
  "id, first_name, last_name, reason, scheduled_at, status, completed_at, cancelled_at, created_at, version";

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
  /** Do not give this to get all statuses, latest first. */
  view?: ConsultationView;
  /**
   * Finds this text in a name or reason. Upper case and lower case are the
   * same.
   */
  search?: string;
  /** Do not give this to list all consultations that the user can see. */
  studentId?: string;
}

/**
 * Cursor pagination starts after the last row of the previous page. Thus each
 * page is as fast as the first page. With offset pagination, each page is
 * slower than the page before it.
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
    // One more row tells if there is another page.
    .limit(limit + 1);

  if (studentId) query = query.eq("student_id", studentId);
  if (search) query = query.ilike("search_text", toLikePattern(search));
  if (filter) query = query.in("status", filter.statuses);
  if (cursor) {
    const position = decodeCursor(cursor);
    query = query
      // Lets Postgres go directly to this row in the index. Without this,
      // Postgres reads all the rows before it.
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
 * Counts the consultations of the user in the database. Thus the totals are
 * correct for all rows, also rows that the page did not get.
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
  // Do not send student_id. The database gets it from the token of the user.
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

interface ConsultationKey {
  id: string;
  /**
   * Finds only a consultation of this student. This is also true for a user
   * with read_all.
   */
  studentId: string;
}

/**
 * Throws 404 if the consultation does not exist or is not the consultation of
 * the student.
 */
export async function getConsultation(
  supabase: DatabaseClient,
  { id, studentId }: ConsultationKey,
): Promise<Consultation> {
  if (!z.uuid().safeParse(id).success) throw notFound();

  const { data, error } = await supabase
    .from("consultations")
    .select(COLUMNS)
    .eq("id", id)
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw notFound();

  return toConsultation(data);
}

interface UpdateOptions extends ConsultationKey {
  /**
   * The version that the change starts from. It comes from the If-Match
   * header. Null changes each version.
   */
  version: number | null;
  changes: UpdateConsultation;
}

/**
 * Changes a consultation only if its version did not change. Throws 412 if a
 * different change occurred first. Throws 404 if the consultation is not found.
 */
export async function updateConsultation(
  supabase: DatabaseClient,
  { id, studentId, version, changes }: UpdateOptions,
): Promise<Consultation> {
  if (!z.uuid().safeParse(id).success) throw notFound();

  let query = supabase
    .from("consultations")
    .update(toUpdate(changes))
    .eq("id", id)
    .eq("student_id", studentId);
  if (version !== null) query = query.eq("version", version);

  const { data, error } = await query.select(COLUMNS).maybeSingle();
  if (error) throw mapConsultationError(error);
  if (data) return toConsultation(data);

  // No row changed. Find if the version was old or if the row is missing.
  await getConsultation(supabase, { id, studentId });
  throw editConflict();
}

/**
 * Finds the rows after the cursor. If two rows have the same time, the id puts
 * them in order.
 */
function rowsAfter({ scheduledAt, id }: Cursor, ascending: boolean): string {
  const after = ascending ? "gt" : "lt";
  return `scheduled_at.${after}."${scheduledAt}",and(scheduled_at.eq."${scheduledAt}",id.${after}.${id})`;
}

/**
 * Makes wildcards in the text of the user match only themselves. Supabase
 * changes "*" to "%", and "*" has no escape. Thus "*" matches one character of
 * any type.
 */
function toLikePattern(search: string): string {
  const literal = search.replace(/[\\%_]/g, "\\$&").replaceAll("*", "_");
  return `%${literal}%`;
}

/**
 * Only one field has a value. The request does not include undefined fields.
 */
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
    etag: toEtag(row.version),
  };
}
