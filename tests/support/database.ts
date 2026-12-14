import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { readSupabaseStatus } from "../../scripts/supabase-status.ts";

type Client = SupabaseClient<Database>;

export interface TestUser {
  id: string;
  client: Client;
}

const url = readSupabaseStatus("API_URL");
const publishableKey = readSupabaseStatus("PUBLISHABLE_KEY");
const secretKey = readSupabaseStatus("SECRET_KEY");

function connect(key: string): Client {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const anonymousClient = connect(publishableKey);
const serviceClient = connect(secretKey);

/** Uses a token directly, as someone who had copied it would. */
export function clientWithToken(token: string): Client {
  return createClient<Database>(url, publishableKey, {
    accessToken: async () => token,
  });
}

/** Signs up through the public API, exactly as an attacker could. */
export async function createStudent(metadata = {}): Promise<TestUser> {
  const client = connect(publishableKey);
  const { data, error } = await client.auth.signUp({
    email: `${randomUUID()}@example.com`,
    password: "password123",
    options: { data: metadata },
  });
  if (error || !data.user) throw error ?? new Error("Sign up failed");
  return { id: data.user.id, client };
}

export async function grantRole(userId: string, role: string): Promise<void> {
  const { error } = await serviceClient
    .from("user_roles")
    .insert({ user_id: userId, role_key: role });
  if (error) throw error;
}

export async function revokeRole(userId: string, role: string): Promise<void> {
  const { error } = await serviceClient
    .from("user_roles")
    .delete()
    .match({ user_id: userId, role_key: role });
  if (error) throw error;
}

export async function createAdmin(): Promise<TestUser> {
  const admin = await createStudent();
  await revokeRole(admin.id, "student");
  await grantRole(admin.id, "admin");
  return admin;
}

export function bookingInput(scheduledAt = daysFromNow(7)) {
  return {
    first_name: "Ada",
    last_name: "Lovelace",
    reason: "Exam preparation",
    scheduled_at: scheduledAt,
  };
}

export function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

/** Books a consultation and returns its id. */
export async function book(
  user: TestUser,
  scheduledAt?: string,
): Promise<string> {
  const { data, error } = await user.client
    .from("consultations")
    .insert(bookingInput(scheduledAt))
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}
